import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError, deleteOrganizerEvent, fetchOrganizerEvents } from '../lib/api.js';
import { getCategory } from '../data/events.js';
import { formatDateSpan } from '../lib/format.js';
import SmartImage from '../components/SmartImage.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import {
  CalendarIcon,
  CompassIcon,
  EditIcon,
  PinIcon,
  PlusIcon,
  TrashIcon,
} from '../components/Icons.jsx';

function StatCard({ label, value, tone = '' }) {
  return (
    <div className={`organizer-stat${tone ? ` organizer-stat--${tone}` : ''}`}>
      <span className="organizer-stat-label">{label}</span>
      <strong className="organizer-stat-value">{value}</strong>
    </div>
  );
}

export default function OrganizerDashboard({ onNotice }) {
  const { user, token, logout } = useAuth();
  const [events, setEvents] = useState([]);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleSessionExpired = useCallback(() => {
    logout();
    window.location.replace('#/login?next=%2Forganizer');
  }, [logout]);

  const loadEvents = useCallback(
    async ({ quiet = false } = {}) => {
      if (!quiet) setLoadState('loading');
      setLoadError('');

      try {
        const data = await fetchOrganizerEvents(token);
        setEvents(Array.isArray(data.events) ? data.events : []);
        setLoadState('ready');
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          handleSessionExpired();
          return;
        }
        if (error instanceof ApiError && error.status === 403) {
          setLoadState('forbidden');
          return;
        }

        const message =
          error instanceof ApiError ? error.message : 'Could not load your events. Try again.';

        if (quiet) {
          setLoadError(`The list could not be refreshed. ${message}`);
          setLoadState('ready');
        } else {
          setLoadError(message);
          setLoadState('error');
        }
      }
    },
    [token, handleSessionExpired]
  );

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const counts = useMemo(() => {
    const published = events.filter((item) => item.status === 'published').length;
    const draft = events.filter((item) => item.status === 'draft').length;
    return { total: events.length, published, draft };
  }, [events]);

  function openDeleteDialog(item) {
    setDeleteError('');
    setDeleteTarget(item);
  }

  function closeDeleteDialog() {
    if (deleteBusy) return;
    setDeleteTarget(null);
    setDeleteError('');
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleteBusy) return;
    const target = deleteTarget;
    setDeleteBusy(true);
    setDeleteError('');

    try {
      await deleteOrganizerEvent(token, target.id);

      // The server confirmed the deletion. Update the UI only now.
      setDeleteTarget(null);
      setEvents((current) => current.filter((item) => item.id !== target.id));
      onNotice(`“${target.title}” was deleted.`);
      await loadEvents({ quiet: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleSessionExpired();
        return;
      }

      if (error instanceof ApiError && error.status === 404) {
        setDeleteError('This event was not found. It may already be deleted.');
      } else {
        setDeleteError(
          error instanceof ApiError ? error.message : 'Could not delete the event. Try again.'
        );
      }
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Organizer dashboard</p>
          <h1>Welcome, {user.name}</h1>
          <p className="page-head-text">
            Create events, keep your listings up to date and publish when you are ready.
          </p>
          <div className="organizer-head-actions">
            <a className="btn btn--primary" href="#/organizer/events/new">
              <PlusIcon width={17} height={17} />
              Create Event
            </a>
          </div>
        </div>
      </section>

      <section className="organizer-section" aria-label="Organizer events">
        <div className="container">
          {loadState === 'loading' && (
            <div className="organizer-state" role="status">
              <h2>Loading your events</h2>
              <p>Please wait while we load your organizer events.</p>
            </div>
          )}

          {loadState === 'forbidden' && (
            <div className="organizer-state" role="alert">
              <h2>Organizer access is required</h2>
              <p>
                Your account cannot open the organizer dashboard. Only approved organizer accounts
                can manage events.
              </p>
              <a className="btn btn--primary" href="#/account">
                Go to My Account
              </a>
            </div>
          )}

          {loadState === 'error' && (
            <div className="organizer-state" role="alert">
              <h2>Could not load your events</h2>
              <p>{loadError || 'The server did not answer. Try again.'}</p>
              <button type="button" className="btn btn--primary" onClick={() => loadEvents()}>
                Try again
              </button>
            </div>
          )}

          {loadState === 'ready' && (
            <>
              <div className="organizer-stats">
                <StatCard label="Total events" value={counts.total} />
                <StatCard label="Published events" value={counts.published} tone="published" />
                <StatCard label="Draft events" value={counts.draft} tone="draft" />
              </div>

              <div className="organizer-list-head">
                <div>
                  <h2>Your events</h2>
                  <p>Manage your drafts and published events from one list.</p>
                </div>
              </div>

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

              {events.length === 0 ? (
                <div className="empty-state organizer-empty">
                  <span className="empty-icon" aria-hidden="true">
                    <CompassIcon width={30} height={30} />
                  </span>
                  <h2>No events yet</h2>
                  <p>
                    You have not created any events. Start with a draft, then publish it when the
                    details are ready.
                  </p>
                  <a className="btn btn--primary" href="#/organizer/events/new">
                    <PlusIcon width={17} height={17} />
                    Create your first event
                  </a>
                </div>
              ) : (
                <ul className="organizer-event-list">
                  {events.map((item) => {
                    const category = getCategory(item.category);
                    const isPublished = item.status === 'published';

                    return (
                      <li key={item.id} className="organizer-event-row">
                        <div className="organizer-thumb">
                          <SmartImage
                            src={item.image}
                            alt={`${item.title} cover`}
                            className="organizer-thumb-img"
                          />
                        </div>

                        <div className="organizer-event-info">
                          <div className="organizer-event-badges">
                            <span
                              className={`status-badge status-badge--${
                                isPublished ? 'published' : 'draft'
                              }`}
                            >
                              {isPublished ? 'Published' : 'Draft'}
                            </span>
                            {category && (
                              <span className="organizer-category">{category.name}</span>
                            )}
                          </div>

                          <h3 className="organizer-event-title">{item.title}</h3>

                          <ul className="organizer-event-meta">
                            <li>
                              <CalendarIcon width={16} height={16} />
                              <span>{formatDateSpan(item.date, item.endDate)}</span>
                            </li>
                            <li>
                              <PinIcon width={16} height={16} />
                              <span>
                                {item.venue}, {item.location}
                              </span>
                            </li>
                          </ul>
                        </div>

                        <div className="organizer-event-actions">
                          <a
                            className="btn btn--small btn--outline"
                            href={`#/organizer/events/${item.id}/edit`}
                            aria-label={`Edit ${item.title}`}
                          >
                            <EditIcon width={15} height={15} />
                            Edit
                          </a>
                          <button
                            type="button"
                            className="btn btn--small btn--danger-outline"
                            onClick={() => openDeleteDialog(item)}
                            aria-label={`Delete ${item.title}`}
                          >
                            <TrashIcon width={15} height={15} />
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this event?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” will be permanently deleted. Its details, status and uploaded cover image will be removed. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete event"
        busy={deleteBusy}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteDialog}
      />
    </>
  );
}
