import { useCallback, useEffect, useState } from 'react';
import SmartImage from '../components/SmartImage.jsx';
import { getCategory } from '../data/events.js';
import {
  ApiError,
  cancelEventRegistration,
  fetchMyRegistrations,
  fetchPublicEvent,
  registerForEvent,
} from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateSpan, formatTimeSpan } from '../lib/format.js';
import { CalendarIcon, PinIcon, ArrowRightIcon, CompassIcon } from '../components/Icons.jsx';

function getInitials(name) {
  return (
    String(name || '')
      .split(/\s+/)
      .filter((word) => /^[A-Za-z]/.test(word))
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join('') || '?'
  );
}

function DetailState({ title, text, children, alert = false }) {
  return (
    <section className="section">
      <div className="container">
        <div className="empty-state" role={alert ? 'alert' : undefined}>
          {!alert && (
            <span className="empty-icon" aria-hidden="true">
              <CompassIcon width={30} height={30} />
            </span>
          )}
          <h1>{title}</h1>
          <p>{text}</p>
          {children}
        </div>
      </div>
    </section>
  );
}

export default function EventDetail({ eventId, onNotice }) {
  const { user, token, status: authStatus, logout } = useAuth();
  const [eventState, setEventState] = useState('loading');
  const [event, setEvent] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [regState, setRegState] = useState('idle');
  const [registration, setRegistration] = useState(null);
  const [regError, setRegError] = useState('');
  const [actionBusy, setActionBusy] = useState(null);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');

  const handleSessionExpired = useCallback(() => {
    logout();
    window.location.replace(
      `#/login?next=${encodeURIComponent(`/events/${encodeURIComponent(eventId)}`)}`
    );
  }, [logout, eventId]);

  // Load the published event from the database.
  useEffect(() => {
    let active = true;
    setEventState('loading');
    setEvent(null);
    setLoadError('');
    setRegistration(null);
    setRegState('idle');
    setMessage('');
    setActionError('');

    if (!/^[1-9]\d*$/.test(String(eventId || ''))) {
      setEventState('invalid');
      return undefined;
    }

    fetchPublicEvent(eventId)
      .then((data) => {
        if (!active) return;
        setEvent(data.event);
        setEventState('ready');
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError) {
          if (error.status === 400) setEventState('invalid');
          else if (error.status === 404) setEventState('not-found');
          else {
            setLoadError(error.message || 'Could not load this event.');
            setEventState('error');
          }
        } else {
          setLoadError('Could not load this event. Try again.');
          setEventState('error');
        }
      });

    return () => {
      active = false;
    };
  }, [eventId, reloadKey]);

  const loadRegistration = useCallback(async () => {
    if (!event || user?.role !== 'participant' || !token) return;

    setRegState('loading');
    setRegError('');

    try {
      const data = await fetchMyRegistrations(token);
      const mine = (Array.isArray(data.registrations) ? data.registrations : []).filter(
        (item) => item.event?.id === event.id
      );
      setRegistration(mine.find((item) => item.status === 'registered') || null);
      setRegState('ready');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleSessionExpired();
        return;
      }
      setRegError(
        error instanceof ApiError ? error.message : 'Could not check your registration.'
      );
      setRegState('error');
    }
  }, [event, user, token, handleSessionExpired]);

  useEffect(() => {
    if (eventState === 'ready' && event) {
      loadRegistration();
    }
  }, [eventState, event, loadRegistration]);

  async function handleRegister() {
    if (actionBusy || !event) return;
    setActionBusy('register');
    setActionError('');
    setMessage('');

    try {
      const data = await registerForEvent(token, event.id);
      setRegistration(data.registration);
      setRegState('ready');
      setMessage('You are registered for this event.');
      if (onNotice) onNotice(`You are registered for “${event.title}”.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleSessionExpired();
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        setMessage('You are already registered for this event.');
        await loadRegistration();
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setActionError('This event is no longer available.');
        return;
      }
      setActionError(
        error instanceof ApiError ? error.message : 'Could not register. Try again.'
      );
    } finally {
      setActionBusy(null);
    }
  }

  async function handleCancel() {
    if (actionBusy || !event) return;
    setActionBusy('cancel');
    setActionError('');
    setMessage('');

    try {
      await cancelEventRegistration(token, event.id);
      setRegistration(null);
      setRegState('ready');
      setMessage('Your registration was cancelled.');
      if (onNotice) onNotice(`Your registration for “${event.title}” was cancelled.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleSessionExpired();
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setRegistration(null);
        setActionError('This registration was not found. The status has been refreshed.');
        await loadRegistration();
        return;
      }
      setActionError(
        error instanceof ApiError ? error.message : 'Could not cancel. Try again.'
      );
    } finally {
      setActionBusy(null);
    }
  }

  if (eventState === 'loading') {
    return (
      <DetailState title="Loading event" text="Please wait while we load the event details." />
    );
  }

  if (eventState === 'invalid') {
    return (
      <DetailState title="Event not found" text="This event link is not valid." alert>
        <a className="btn btn--primary" href="#/explore">
          Back to Explore Events
        </a>
      </DetailState>
    );
  }

  if (eventState === 'not-found') {
    return (
      <DetailState
        title="Event not found"
        text="This event does not exist or is not published. Explore other events instead."
        alert
      >
        <a className="btn btn--primary" href="#/explore">
          Back to Explore Events
        </a>
      </DetailState>
    );
  }

  if (eventState === 'error') {
    return (
      <DetailState title="Could not load this event" text={loadError || 'Try again.'} alert>
        <div className="notice-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Try again
          </button>
          <a className="btn btn--outline" href="#/explore">
            Back to Explore Events
          </a>
        </div>
      </DetailState>
    );
  }

  const category = getCategory(event.category);
  const dateLabel = formatDateSpan(event.date, event.endDate);
  const timeLabel = formatTimeSpan(event.date, event.endDate);
  const hasStarted = new Date(event.date).getTime() <= Date.now();
  const hasEnded = new Date(event.endDate).getTime() <= Date.now();
  const isParticipant = user?.role === 'participant';
  const isRegistered = Boolean(registration && registration.status === 'registered');
  const loginHref = `#/login?next=${encodeURIComponent(`/events/${event.id}`)}`;

  let statusLabel = 'Sign in to register';
  if (user?.role === 'participant') {
    if (regState === 'loading') statusLabel = 'Checking…';
    else if (regState === 'error') statusLabel = 'Status unavailable';
    else statusLabel = isRegistered ? 'Registered' : hasStarted ? 'Registration closed' : 'Not registered';
  } else if (user?.role === 'organizer') {
    statusLabel = 'Not available for organizers';
  } else if (user?.role === 'admin') {
    statusLabel = 'Not available for admins';
  }

  return (
    <div className="detail-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href="#/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="#/explore">Explore Events</a>
          <span aria-hidden="true">/</span>
          {category ? (
            <a href={`#/explore?category=${category.id}`}>{category.name}</a>
          ) : (
            <span>Event</span>
          )}
        </nav>

        <div className="detail-hero">
          <SmartImage
            src={event.imageLarge}
            alt={`${event.title} cover photograph`}
            className="detail-hero-img"
            loading="eager"
            fetchPriority="high"
          />
          <div className="detail-hero-overlay" aria-hidden="true" />
          <div className="detail-hero-content">
            {category && (
              <a className="detail-category" href={`#/explore?category=${category.id}`}>
                {category.name}
              </a>
            )}
            <h1>{event.title}</h1>
            <p className="detail-tagline">{event.shortDescription}</p>
          </div>
        </div>

        <div className="detail-layout">
          <article className="detail-main">
            <ul className="detail-facts">
              <li>
                <CalendarIcon width={20} height={20} />
                <div>
                  <span>Date &amp; time</span>
                  <strong>{dateLabel}</strong>
                  <em>{timeLabel}</em>
                </div>
              </li>
              <li>
                <PinIcon width={20} height={20} />
                <div>
                  <span>Venue</span>
                  <strong>{event.venue}</strong>
                  <em>{event.location}</em>
                </div>
              </li>
            </ul>

            <section className="detail-section" aria-labelledby="about-event-title">
              <h2 id="about-event-title">About this event</h2>
              {(Array.isArray(event.description) ? event.description : [event.description])
                .filter(Boolean)
                .map((paragraph, index) => (
                  <p key={`${index}-${String(paragraph).slice(0, 24)}`}>{paragraph}</p>
                ))}
            </section>

            <section className="detail-section" aria-labelledby="organizer-title">
              <h2 id="organizer-title">Organizer</h2>
              <div className="organizer-card">
                <span className="organizer-avatar" aria-hidden="true">
                  {getInitials(event.organizer?.name)}
                </span>
                <div>
                  <strong>{event.organizer?.name || 'EventSphere organizer'}</strong>
                  <span className="organizer-role">{event.organizer?.role || 'Organizer'}</span>
                  <p>This event is hosted by an approved EventSphere organizer.</p>
                </div>
              </div>
            </section>
          </article>

          <aside className="detail-side" aria-label="Event summary">
            <div className="booking-card">
              <p className="booking-label">Event summary</p>
              <h2>{event.title}</h2>

              <dl className="booking-facts">
                {category && (
                  <div>
                    <dt>Category</dt>
                    <dd>{category.name}</dd>
                  </div>
                )}
                <div>
                  <dt>Date</dt>
                  <dd>{dateLabel}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{timeLabel}</dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>{event.venue}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{event.location}</dd>
                </div>
                <div>
                  <dt>Registration</dt>
                  <dd>
                    <span
                      className={`registration-status registration-status--${
                        isRegistered
                          ? 'registered'
                          : isParticipant && (regState === 'loading' || regState === 'error')
                            ? 'loading'
                            : 'none'
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="booking-action">
                {authStatus === 'loading' && (
                  <p className="booking-muted" role="status">
                    Checking your session…
                  </p>
                )}

                {authStatus !== 'loading' && !user && (
                  <>
                    <a className="btn btn--primary btn--block" href={loginHref}>
                      Login to Register
                      <ArrowRightIcon width={17} height={17} />
                    </a>
                    <p className="booking-hint">
                      Sign in with a participant account to register for this event.
                    </p>
                  </>
                )}

                {user?.role === 'organizer' && (
                  <p className="booking-notice" role="note">
                    Organizer accounts cannot register for events as participants. Use your
                    organizer dashboard to manage your events.
                  </p>
                )}

                {user?.role === 'admin' && (
                  <p className="booking-notice" role="note">
                    Admin accounts cannot register for events as participants.
                  </p>
                )}

                {isParticipant && (
                  <>
                    {regState === 'loading' && (
                      <p className="booking-muted" role="status">
                        Checking your registration…
                      </p>
                    )}

                    {regState === 'error' && (
                      <p className="form-error" role="alert">
                        {regError || 'Could not check your registration.'}{' '}
                        <button
                          type="button"
                          className="text-btn text-btn--inline"
                          onClick={loadRegistration}
                        >
                          Try again
                        </button>
                      </p>
                    )}

                    {regState === 'ready' && isRegistered && (
                      <>
                        <p className="registration-confirm" role="status">
                          You are registered for this event.
                        </p>
                        {hasEnded ? (
                          <p className="booking-muted">This event has ended.</p>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--outline btn--block"
                            onClick={handleCancel}
                            disabled={actionBusy !== null}
                          >
                            {actionBusy === 'cancel' ? 'Cancelling…' : 'Cancel Registration'}
                          </button>
                        )}
                      </>
                    )}

                    {regState === 'ready' && !isRegistered && (
                      <>
                        {hasStarted ? (
                          <button type="button" className="btn btn--primary btn--block" disabled>
                            Registration closed
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--primary btn--block"
                            onClick={handleRegister}
                            disabled={actionBusy !== null}
                          >
                            {actionBusy === 'register' ? 'Registering…' : 'Register Now'}
                            {actionBusy === null && (
                              <ArrowRightIcon width={17} height={17} />
                            )}
                          </button>
                        )}
                        {hasStarted && (
                          <p className="booking-hint">
                            This event has already started. Registration is closed.
                          </p>
                        )}
                      </>
                    )}

                    {message && (
                      <p className="registration-message" role="status">
                        {message}
                      </p>
                    )}

                    {actionError && (
                      <p className="form-error" role="alert">
                        {actionError}
                      </p>
                    )}
                  </>
                )}
              </div>

              <p className="booking-hint">Registration is free. No payment is needed.</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
