import { useMemo, useState } from 'react';
import { CATEGORIES, EVENTS } from '../data/events.js';
import { filterEvents } from '../lib/filterEvents.js';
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

  const results = useMemo(
    () => filterEvents(EVENTS, { query, category }),
    [query, category]
  );

  const trimmedQuery = query.trim();
  const hasFilters = trimmedQuery !== '' || category !== 'all';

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
              Showing <strong>{results.length}</strong> of {EVENTS.length} events
              {trimmedQuery ? ` for “${trimmedQuery}”` : ''}
            </p>
            {hasFilters && (
              <button type="button" className="text-btn" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>

          {results.length > 0 ? (
            <EventGrid events={results} />
          ) : (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">
                <CompassIcon width={30} height={30} />
              </span>
              <h2>No events match your search</h2>
              <p>
                Try a different event name, category or city. Clear the filters
                to see all {EVENTS.length} demo events.
              </p>
              <button type="button" className="btn btn--primary" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
