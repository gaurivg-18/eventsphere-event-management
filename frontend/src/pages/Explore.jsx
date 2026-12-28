import { useCallback, useEffect, useRef, useState } from 'react';
import { CATEGORIES, EVENTS } from '../data/events.js';
import { filterEvents } from '../lib/filterEvents.js';
import { ApiError, fetchPublicEvents } from '../lib/api.js';
import EventGrid from '../components/EventGrid.jsx';
import { SearchIcon, CompassIcon } from '../components/Icons.jsx';

function isValidCategory(categoryId) {
  return CATEGORIES.some((category) => category.id === categoryId);
}

export default function Explore({ initialQuery = '', initialCategory = 'all' }) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(
    isValidCategory(initialCategory) ? initialCategory : 'all'
  );
  // state: loading | ready | error
  const [state, setState] = useState('loading');
  const [events, setEvents] = useState([]);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  const trimmedQuery = query.trim();
  const hasFilters = trimmedQuery !== '' || category !== 'all';

  // Search and category filtering run on the backend. If the server cannot be
  // reached, the page falls back to the sample events and filters them locally.
  const loadEvents = useCallback(async (nextQuery, nextCategory) => {
    const id = ++requestId.current;
    setState('loading');
    setError('');

    try {
      const data = await fetchPublicEvents({ q: nextQuery.trim(), category: nextCategory });
      if (id !== requestId.current) return;
      setEvents(Array.isArray(data.events) ? data.events : []);
      setFallback(false);
      setState('ready');
    } catch (loadError) {
      if (id !== requestId.current) return;

      if (loadError instanceof ApiError && loadError.status === 0) {
        setEvents(filterEvents(EVENTS, { query: nextQuery, category: nextCategory }));
        setFallback(true);
        setState('ready');
        return;
      }

      setError(
        loadError instanceof ApiError ? loadError.message : 'Could not load events. Try again.'
      );
      setState('error');
    }
  }, []);

  useEffect(() => {
    const delay = query.trim() ? 300 : 0;
    const timer = window.setTimeout(() => {
      loadEvents(query, category);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [query, category, reloadKey, loadEvents]);

  // Keep the URL shareable without a full re-render of the page.
  function syncUrl(nextQuery, nextCategory) {
    const params = new URLSearchParams();
    if (nextQuery.trim()) {
      params.set('q', nextQuery.trim());
    }
    if (nextCategory !== 'all') {
      params.set('category', nextCategory);
    }
    const search = params.toString();
    window.history.replaceState(null, '', `#/explore${search ? `?${search}` : ''}`);
  }

  function updateQuery(nextQuery) {
    setQuery(nextQuery);
    syncUrl(nextQuery, category);
  }

  function updateCategory(nextCategory) {
    setCategory(nextCategory);
    syncUrl(query, nextCategory);
  }

  function clearFilters() {
    setQuery('');
    setCategory('all');
    syncUrl('', 'all');
  }

  function retry() {
    setReloadKey((value) => value + 1);
  }

  const resultCount = events.length;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Explore events</p>
          <h1>Find an event that fits your vibe</h1>
          <p className="page-head-text">
            Search by event name, category or city. Use the category filters to
            narrow the list.
          </p>
        </div>
      </section>

      <section className="section section--explore" aria-label="Event search and results">
        <div className="container">
          <div className="filter-panel">
            <form
              className="filter-search"
              role="search"
              onSubmit={(event) => event.preventDefault()}
            >
              <SearchIcon className="filter-search-icon" />
              <label className="sr-only" htmlFor="explore-search">
                Search events by event name, category or location
              </label>
              <input
                id="explore-search"
                type="search"
                placeholder="Search by event name, category or location"
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
                autoComplete="off"
              />
            </form>

            <div className="filter-chips" role="group" aria-label="Filter by category">
              <button
                type="button"
                className={`chip${category === 'all' ? ' is-active' : ''}`}
                aria-pressed={category === 'all'}
                onClick={() => updateCategory('all')}
              >
                All events
              </button>
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip${category === item.id ? ' is-active' : ''}`}
                  aria-pressed={category === item.id}
                  onClick={() => updateCategory(item.id)}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>

          <div className="results-bar">
            <p aria-live="polite">
              {state === 'loading' && 'Loading events…'}
              {state === 'error' && 'Events could not be loaded.'}
              {state === 'ready' &&
                (fallback ? (
                  <>
                    Showing <strong>{resultCount}</strong> of {EVENTS.length} sample events
                    {trimmedQuery ? ` for “${trimmedQuery}”` : ''}
                  </>
                ) : (
                  <>
                    Showing <strong>{resultCount}</strong>{' '}
                    {resultCount === 1 ? 'event' : 'events'}
                    {trimmedQuery ? ` for “${trimmedQuery}”` : ''}
                  </>
                ))}
            </p>
            {hasFilters && (
              <button type="button" className="text-btn" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>

          {state === 'ready' && fallback && (
            <p className="discovery-note" role="status">
              The server is not available. Sample events are shown and filtered in the browser.
            </p>
          )}

          {state === 'loading' && (
            <div className="discovery-state" role="status">
              <span className="discovery-spinner" aria-hidden="true" />
              <h2>Loading events</h2>
              <p>Please wait while we search published events.</p>
            </div>
          )}

          {state === 'error' && (
            <div className="discovery-state discovery-state--error" role="alert">
              <h2>Could not load events</h2>
              <p>{error || 'The server did not answer. Try again.'}</p>
              <button type="button" className="btn btn--primary" onClick={retry}>
                Try again
              </button>
            </div>
          )}

          {state === 'ready' && resultCount > 0 && (
            <EventGrid events={events} />
          )}

          {state === 'ready' && resultCount === 0 && (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">
                <CompassIcon width={30} height={30} />
              </span>
              <h2>No events match your search</h2>
              <p>
                {hasFilters
                  ? 'Try a different event name, category or city. Clear the filters to see all events.'
                  : 'No events are published yet. Check back soon.'}
              </p>
              {hasFilters && (
                <button type="button" className="btn btn--primary" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
