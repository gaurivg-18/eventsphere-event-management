import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  deleteAdminEvent,
  fetchAdminEvent,
  fetchAdminEvents,
  updateAdminEventStatus,
} from '../lib/api.js';
import { CATEGORIES, getCategory } from '../data/events.js';
import { formatDate, formatDateSpan, formatTimeSpan } from '../lib/format.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { SearchIcon } from '../components/Icons.jsx';

export default function AdminEvents({ token, onNotice, onSessionExpired }) {
  const [searchInput, setSearchInput] = useState('');
  const [organizerInput, setOrganizerInput] = useState('');
  const [query, setQuery] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [state, setState] = useState('loading');
  const [data, setData] = useState({ events: [], total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loadError, setLoadError] = useState('');
  const [detailEvent, setDetailEvent] = useState(null);
  const [detailLoadingId, setDetailLoadingId] = useState(null);
  const [detailError, setDetailError] = useState('');
  const [action, setAction] = useState(null); // { type: 'status' | 'delete', event, nextStatus }
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const requestId = useRef(0);

  // Debounce text filters so typing does not send a request per key.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(searchInput.trim());
      setOrganizer(organizerInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, organizerInput]);

  const loadEvents = useCallback(
    async ({ quiet = false } = {}) => {
      const id = ++requestId.current;
      if (!quiet) setState('loading');
      setLoadError('');

      try {
        const result = await fetchAdminEvents(token, {
          q: query,
          category,
          status,
          organizer,
          page,
          limit: 10,
        });
        if (requestId.current !== id) return;
        setData({
          events: Array.isArray(result.events) ? result.events : [],
          total: result.total || 0,
          page: result.page || page,
          limit: result.limit || 10,
          totalPages: result.totalPages || 1,
        });
        setState('ready');
      } catch (error) {
        if (requestId.current !== id) return;
        if (error instanceof ApiError && error.status === 401) {
          onSessionExpired();
          return;
        }
        if (error instanceof ApiError && error.status === 403) {
          setState('forbidden');
          return;
        }
        const message =
          error instanceof ApiError ? error.message : 'Could not load events. Try again.';
        if (quiet) {
          setLoadError(message);
          setState('ready');
        } else {
          setLoadError(message);
          setState('error');
        }
      }
    },
    [token, query, category, status, organizer, page, onSessionExpired]
  );

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  async function toggleDetails(event) {
    if (detailLoadingId) return;
    if (detailEvent && detailEvent.id === event.id) {
      setDetailEvent(null);
      setDetailError('');
      return;
    }

    setDetailLoadingId(event.id);
    setDetailError('');
    try {
      const result = await fetchAdminEvent(token, event.id);
      setDetailEvent(result.event);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      setDetailEvent(null);
      setDetailError(
        error instanceof ApiError ? error.message : 'Could not load the event details. Try again.'
      );
    } finally {
      setDetailLoadingId(null);
    }
  }

  function openStatusDialog(event, nextStatus) {
    setActionError('');
    setAction({ type: 'status', event, nextStatus });
  }

  function openDeleteDialog(event) {
    setActionError('');
    setAction({ type: 'delete', event });
  }

  function closeActionDialog() {
    if (actionBusy) return;
    setAction(null);
    setActionError('');
  }

  async function handleConfirmAction() {
    if (!action || actionBusy) return;
    const current = action;
    setActionBusy(true);
    setActionError('');

    try {
      if (current.type === 'status') {
        const result = await updateAdminEventStatus(token, current.event.id, current.nextStatus);
        setAction(null);
        onNotice(
          `“${current.event.title}” is now ${
            current.nextStatus === 'published' ? 'published' : 'a draft'
          }.`
        );
        if (detailEvent && detailEvent.id === current.event.id) {
          setDetailEvent(result.event);
        }
        await loadEvents({ quiet: true });
      } else {
        await deleteAdminEvent(token, current.event.id);
        setAction(null);
        onNotice(`“${current.event.title}” was deleted.`);
        if (detailEvent && detailEvent.id === current.event.id) {
          setDetailEvent(null);
        }
        await loadEvents({ quiet: true });
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setAction(null);
        onNotice('This event was not found. The list has been refreshed.');
        await loadEvents({ quiet: true });
        return;
      }
      if (error instanceof ApiError && error.status === 409 && current.type === 'status') {
        setAction(null);
        onNotice(error.message);
        await loadEvents({ quiet: true });
        return;
      }
      setActionError(
        error instanceof ApiError ? error.message : 'Could not complete the action. Try again.'
      );
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <>
      <div className="organizer-list-head admin-list-head">
        <div>
          <h2>Events</h2>
          <p>View all events, including drafts. Publish, unpublish or remove events safely.</p>
        </div>
      </div>

      <div className="admin-toolbar admin-toolbar--events">
        <label className="filter-search admin-search">
          <span className="filter-search-icon" aria-hidden="true">
            <SearchIcon width={18} height={18} />
          </span>
          <span className="sr-only">Search events by title</span>
          <input
            type="search"
            placeholder="Search by title"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </label>

        <label className="filter-search admin-search">
          <span className="sr-only">Filter by organizer</span>
          <input
            type="search"
            placeholder="Organizer name, email or organization"
            value={organizerInput}
            onChange={(event) => setOrganizerInput(event.target.value)}
          />
        </label>

        <label className="admin-select">
          <span>Category</span>
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="admin-select">
          <span>Status</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </label>
      </div>

      {state === 'loading' && (
        <div className="organizer-state" role="status">
          <h2>Loading events</h2>
          <p>Please wait while we load events from the database.</p>
        </div>
      )}

      {state === 'forbidden' && (
        <div className="organizer-state" role="alert">
          <h2>Admin access is required</h2>
          <p>Only admin accounts can manage events.</p>
        </div>
      )}

      {state === 'error' && (
        <div className="organizer-state" role="alert">
          <h2>Could not load events</h2>
          <p>{loadError || 'The server did not answer. Try again.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => loadEvents()}>
            Try again
          </button>
        </div>
      )}

      {state === 'ready' && (
        <>
          {loadError && (
            <div className="form-error organizer-refresh-error" role="alert">
              {loadError}{' '}
              <button
                type="button"
                className="text-btn text-btn--inline"
                onClick={() => loadEvents()}
              >
                Try again
              </button>
            </div>
          )}

          {detailError && (
            <div className="form-error organizer-refresh-error" role="alert">
              {detailError}
            </div>
          )}

          <p className="results-bar admin-results-bar">
            <span>
              <strong>{data.total}</strong> event{data.total === 1 ? '' : 's'} found
            </span>
            <span>
              Page {data.page} of {data.totalPages}
            </span>
          </p>

          {data.events.length === 0 ? (
            <div className="empty-state organizer-empty">
              <h2>No events found</h2>
              <p>No event matches this search and filter.</p>
            </div>
          ) : (
            <ul className="admin-list">
              {data.events.map((event) => {
                const categoryInfo = getCategory(event.category);
                const isPublished = event.status === 'published';
                const detailOpen = detailEvent && detailEvent.id === event.id;

                return (
                  <li key={event.id} className="admin-card admin-event-card">
                    <div className="admin-card-main">
                      <div className="organizer-event-badges">
                        <span className={`status-badge status-badge--${event.status}`}>
                          {isPublished ? 'Published' : 'Draft'}
                        </span>
                        {categoryInfo && (
                          <span className="organizer-category">{categoryInfo.name}</span>
                        )}
                      </div>

                      <h3 className="admin-card-title">{event.title}</h3>
                      <p className="admin-card-sub">{event.shortDescription}</p>

                      <ul className="organizer-event-meta">
                        <li>
                          <span>
                            Organizer: {event.organizer.name}
                            {event.organizer.organizationName
                              ? ` (${event.organizer.organizationName})`
                              : ''}{' '}
                            · {event.organizer.email}
                          </span>
                        </li>
                        <li>
                          <span>
                            {formatDateSpan(event.date, event.endDate)} ·{' '}
                            {formatTimeSpan(event.date, event.endDate)}
                          </span>
                        </li>
                        <li>
                          <span>
                            {event.venue}, {event.location}
                          </span>
                        </li>
                        <li>
                          <span>
                            Registrations: {event.activeRegistrations} active /{' '}
                            {event.totalRegistrations} total
                          </span>
                        </li>
                      </ul>
                    </div>

                    <div className="admin-card-actions admin-event-actions">
                      <button
                        type="button"
                        className="btn btn--small btn--outline"
                        onClick={() => toggleDetails(event)}
                        aria-expanded={detailOpen}
                        disabled={detailLoadingId === event.id}
                      >
                        {detailLoadingId === event.id
                          ? 'Loading…'
                          : detailOpen
                            ? 'Hide details'
                            : 'View details'}
                      </button>

                      <button
                        type="button"
                        className="btn btn--small btn--outline"
                        onClick={() =>
                          openStatusDialog(event, isPublished ? 'draft' : 'published')
                        }
                      >
                        {isPublished ? 'Unpublish' : 'Publish'}
                      </button>

                      <button
                        type="button"
                        className="btn btn--small btn--danger-outline"
                        onClick={() => openDeleteDialog(event)}
                      >
                        Delete
                      </button>
                    </div>

                    {detailOpen && (
                      <div className="admin-event-detail">
                        <div className="admin-facts">
                          <div>
                            <dt>Created</dt>
                            <dd>{formatDate(detailEvent.createdAt)}</dd>
                          </div>
                          <div>
                            <dt>Last updated</dt>
                            <dd>{formatDate(detailEvent.updatedAt)}</dd>
                          </div>
                          <div>
                            <dt>Organizer organization</dt>
                            <dd>{detailEvent.organizer.organizationName || '—'}</dd>
                          </div>
                          <div>
                            <dt>Organizer email</dt>
                            <dd>{detailEvent.organizer.email}</dd>
                          </div>
                        </div>
                        <h4 className="admin-detail-subtitle">Description</h4>
                        <p className="admin-detail-description">{detailEvent.description}</p>
                        {isPublished && (
                          <a
                            className="btn btn--small btn--outline"
                            href={`#/events/${detailEvent.id}`}
                          >
                            Open public event page
                          </a>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {data.totalPages > 1 && (
            <div className="admin-pagination">
              <button
                type="button"
                className="btn btn--small btn--outline"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </button>
              <span>
                Page {data.page} of {data.totalPages}
              </span>
              <button
                type="button"
                className="btn btn--small btn--outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(action)}
        title={
          action?.type === 'delete'
            ? 'Delete this event?'
            : action?.nextStatus === 'published'
              ? 'Publish this event?'
              : 'Unpublish this event?'
        }
        description={
          !action
            ? ''
            : action.type === 'delete'
              ? `“${action.event.title}” will be permanently deleted. All its registrations will be removed with it, and its cover image will be deleted. This action cannot be undone.`
              : action.nextStatus === 'published'
                ? `“${action.event.title}” will appear in public discovery. Participants can register while registration is open.`
                : `“${action.event.title}” will be hidden from public discovery. Existing registrations are kept.`
        }
        confirmLabel={
          action?.type === 'delete'
            ? 'Delete event'
            : action?.nextStatus === 'published'
              ? 'Publish'
              : 'Unpublish'
        }
        confirmTone={
          action?.type === 'delete' || action?.nextStatus !== 'published' ? 'danger' : 'primary'
        }
        busyLabel={action?.type === 'delete' ? 'Deleting…' : 'Saving…'}
        busy={actionBusy}
        error={actionError}
        onConfirm={handleConfirmAction}
        onCancel={closeActionDialog}
      />
    </>
  );
}
