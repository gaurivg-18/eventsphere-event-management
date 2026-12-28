import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError, fetchOrganizerEvent } from '../lib/api.js';
import OrganizerEventForm from '../components/OrganizerEventForm.jsx';

const EVENT_ID_PATTERN = /^[1-9]\d*$/;

function StateCard({ title, text, children }) {
  return (
    <div className="organizer-state" role={title === 'Loading event' ? 'status' : 'alert'}>
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}

export default function OrganizerEventEdit({ eventId, onNotice }) {
  const { token, logout } = useAuth();
  const [event, setEvent] = useState(null);
  const [pageState, setPageState] = useState('loading');
  const [error, setError] = useState('');

  const handleSessionExpired = useCallback(() => {
    logout();
    const next = `/organizer/events/${encodeURIComponent(eventId)}/edit`;
    window.location.replace(`#/login?next=${encodeURIComponent(next)}`);
  }, [logout, eventId]);

  const loadEvent = useCallback(async () => {
    if (!EVENT_ID_PATTERN.test(String(eventId || ''))) {
      setPageState('invalid');
      return;
    }

    setPageState('loading');
    setError('');

    try {
      const data = await fetchOrganizerEvent(token, eventId);
      setEvent(data.event);
      setPageState('ready');
    } catch (loadError) {
      if (loadError instanceof ApiError) {
        if (loadError.status === 401) {
          handleSessionExpired();
          return;
        }
        if (loadError.status === 403) {
          setPageState('forbidden');
          return;
        }
        if (loadError.status === 404) {
          setPageState('not-found');
          return;
        }
        if (loadError.status === 400) {
          setPageState('invalid');
          return;
        }
        setError(loadError.message || 'Could not load this event.');
      } else {
        setError('Could not load this event. Try again.');
      }
      setPageState('error');
    }
  }, [token, eventId, handleSessionExpired]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Organizer dashboard</p>
          <h1>Edit event</h1>
          <p className="page-head-text">
            {pageState === 'ready' && event
              ? `Update the details or cover image for “${event.title}”.`
              : 'Update the event details or replace its cover image.'}
          </p>
        </div>
      </section>

      <section className="organizer-section" aria-label="Edit event">
        <div className="container">
          <div className="event-form-wrap">
            {pageState === 'loading' && (
              <StateCard
                title="Loading event"
                text="Please wait while we load the event details."
              />
            )}

            {pageState === 'invalid' && (
              <StateCard
                title="This event link is not valid"
                text="Event links use a positive whole number. Open your dashboard and pick an event from the list."
              >
                <a className="btn btn--primary" href="#/organizer">
                  Back to dashboard
                </a>
              </StateCard>
            )}

            {pageState === 'not-found' && (
              <StateCard
                title="Event not found"
                text="This event does not exist, was deleted, or belongs to another organizer."
              >
                <a className="btn btn--primary" href="#/organizer">
                  Back to dashboard
                </a>
              </StateCard>
            )}

            {pageState === 'forbidden' && (
              <StateCard
                title="Organizer access is required"
                text="Your account cannot edit this event. Only approved organizer accounts can manage events."
              >
                <a className="btn btn--primary" href="#/organizer">
                  Back to dashboard
                </a>
              </StateCard>
            )}

            {pageState === 'error' && (
              <StateCard title="Could not load this event" text={error || 'Try again.'}>
                <div className="notice-actions">
                  <button type="button" className="btn btn--primary" onClick={loadEvent}>
                    Try again
                  </button>
                  <a className="btn btn--outline" href="#/organizer">
                    Back to dashboard
                  </a>
                </div>
              </StateCard>
            )}

            {pageState === 'ready' && event && (
              <div className="event-form-card">
                <h2>Event details</h2>
                <p className="auth-intro">
                  Change the fields you need. Select a new cover image to replace the current one.
                </p>
                <OrganizerEventForm
                  mode="edit"
                  event={event}
                  onNotice={onNotice}
                  onSessionExpired={handleSessionExpired}
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
