import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ApiError,
  cancelEventRegistration,
  fetchMyRegistrations,
} from '../lib/api.js';
import { getCategory } from '../data/events.js';
import { formatDate, formatDateSpan, formatTimeSpan } from '../lib/format.js';
import SmartImage from '../components/SmartImage.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import {
  ArrowRightIcon,
  CalendarIcon,
  CompassIcon,
  PinIcon,
  TrashIcon,
} from '../components/Icons.jsx';

function PageNotice({ eyebrow, title, text, action }) {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="page-head-text">{text}</p>
        </div>
      </section>
      <section className="auth-section">
        <div className="container">
          <div className="auth-card auth-card--narrow">{action}</div>
        </div>
      </section>
    </>
  );
}

function BookingRow({ booking, onCancel }) {
  const { event } = booking;
  const category = getCategory(event.category);
  const active = booking.status === 'registered';
  const hasEnded = new Date(event.endDate).getTime() <= Date.now();
  const canCancel = active && !hasEnded;
  const detailsHref = `#/events/${event.id}`;

  return (
    <li className={`booking-row${active ? '' : ' booking-row--cancelled'}`}>
      <a className="booking-thumb" href={detailsHref} tabIndex={-1} aria-hidden="true">
        <SmartImage src={event.image} alt="" className="booking-thumb-img" />
      </a>

      <div className="booking-info">
        <div className="organizer-event-badges">
          <span
            className={`status-badge status-badge--${
              active ? 'registered' : 'cancelled'
            }`}
          >
            {active ? (hasEnded ? 'Event ended' : 'Registered') : 'Cancelled'}
          </span>
          {category && <span className="organizer-category">{category.name}</span>}
        </div>

        <h3 className="booking-event-title">
          <a href={detailsHref}>{event.title}</a>
        </h3>

        <ul className="organizer-event-meta">
          <li>
            <CalendarIcon width={16} height={16} />
            <span>
              {formatDateSpan(event.date, event.endDate)} · {formatTimeSpan(event.date, event.endDate)}
            </span>
          </li>
          <li>
            <PinIcon width={16} height={16} />
            <span>
              {event.venue}, {event.location}
            </span>
          </li>
          <li>
            <CalendarIcon width={16} height={16} />
            <span>
              {active ? 'Registered on' : 'Originally registered on'}{' '}
              {formatDate(booking.registeredAt)}
            </span>
          </li>
        </ul>

        {!active && booking.cancelledAt && (
          <p className="booking-cancelled-note">
            Cancelled on {formatDate(booking.cancelledAt)}.
          </p>
        )}
      </div>

      <div className="booking-row-actions">
        <a className="btn btn--small btn--outline" href={detailsHref}>
          View Event
        </a>
        {canCancel && (
          <button
            type="button"
            className="btn btn--small btn--danger-outline"
            onClick={() => onCancel(booking)}
            aria-label={`Cancel registration for ${event.title}`}
          >
            <TrashIcon width={15} height={15} />
            Cancel Registration
          </button>
        )}
      </div>
    </li>
  );
}

function BookingsView({ token, onNotice, onSessionExpired }) {
  const [state, setState] = useState('loading');
  const [bookings, setBookings] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const loadBookings = useCallback(
    async ({ quiet = false } = {}) => {
      if (!quiet) setState('loading');
      setLoadError('');

      try {
        const data = await fetchMyRegistrations(token);
        setBookings(Array.isArray(data.registrations) ? data.registrations : []);
        setState('ready');
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          onSessionExpired();
          return;
        }
        if (error instanceof ApiError && error.status === 403) {
          setState('forbidden');
          return;
        }

        const message =
          error instanceof ApiError ? error.message : 'Could not load your bookings. Try again.';

        if (quiet) {
          setLoadError(`The list could not be refreshed. ${message}`);
          setState('ready');
        } else {
          setLoadError(message);
          setState('error');
        }
      }
    },
    [token, onSessionExpired]
  );

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const { active, cancelled } = useMemo(() => {
    return {
      active: bookings.filter((item) => item.status === 'registered'),
      cancelled: bookings.filter((item) => item.status === 'cancelled'),
    };
  }, [bookings]);

  function openCancelDialog(booking) {
    setCancelError('');
    setCancelTarget(booking);
  }

  function closeCancelDialog() {
    if (cancelBusy) return;
    setCancelTarget(null);
    setCancelError('');
  }

  async function handleConfirmCancel() {
    if (!cancelTarget || cancelBusy) return;
    const target = cancelTarget;
    setCancelBusy(true);
    setCancelError('');

    try {
      await cancelEventRegistration(token, target.event.id);

      // The server confirmed the cancellation. Update the UI only now.
      setCancelTarget(null);
      onNotice(`Your registration for “${target.event.title}” was cancelled.`);
      await loadBookings({ quiet: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }

      if (error instanceof ApiError && error.status === 404) {
        setCancelTarget(null);
        onNotice('This registration was not found. The list has been refreshed.');
        await loadBookings({ quiet: true });
        return;
      }

      setCancelError(
        error instanceof ApiError ? error.message : 'Could not cancel. Try again.'
      );
    } finally {
      setCancelBusy(false);
    }
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">My bookings</p>
          <h1>My Bookings</h1>
          <p className="page-head-text">
            See the events you registered for, view event details or cancel a registration.
          </p>
        </div>
      </section>

      <section className="organizer-section" aria-label="My event bookings">
        <div className="container">
          {state === 'loading' && (
            <div className="organizer-state" role="status">
              <h2>Loading your bookings</h2>
              <p>Please wait while we load your registrations.</p>
            </div>
          )}

          {state === 'forbidden' && (
            <div className="organizer-state" role="alert">
              <h2>Participant account required</h2>
              <p>Event registration is only for participant accounts.</p>
              <a className="btn btn--primary" href="#/account">
                Go to My Account
              </a>
            </div>
          )}

          {state === 'error' && (
            <div className="organizer-state" role="alert">
              <h2>Could not load your bookings</h2>
              <p>{loadError || 'The server did not answer. Try again.'}</p>
              <button type="button" className="btn btn--primary" onClick={() => loadBookings()}>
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
                    onClick={() => loadBookings()}
                  >
                    Try again
                  </button>
                </div>
              )}

              {active.length === 0 && cancelled.length === 0 ? (
                <div className="empty-state organizer-empty">
                  <span className="empty-icon" aria-hidden="true">
                    <CompassIcon width={30} height={30} />
                  </span>
                  <h2>No bookings yet</h2>
                  <p>
                    You have not registered for any events. Find an event you like and register
                    with your participant account.
                  </p>
                  <a className="btn btn--primary" href="#/explore">
                    Explore Events
                    <ArrowRightIcon width={17} height={17} />
                  </a>
                </div>
              ) : (
                <>
                  <div className="bookings-section">
                    <div className="organizer-list-head">
                      <div>
                        <h2>Upcoming registrations</h2>
                        <p>Active registrations are listed here. You can cancel while the event has not ended.</p>
                      </div>
                    </div>

                    {active.length === 0 ? (
                      <p className="bookings-empty-note">You have no active registrations.</p>
                    ) : (
                      <ul className="booking-list">
                        {active.map((booking) => (
                          <BookingRow
                            key={booking.id}
                            booking={booking}
                            onCancel={openCancelDialog}
                          />
                        ))}
                      </ul>
                    )}
                  </div>

                  {cancelled.length > 0 && (
                    <div className="bookings-section">
                      <div className="organizer-list-head">
                        <div>
                          <h2>Cancelled registrations</h2>
                          <p>These registrations were cancelled. They stay listed for your records.</p>
                        </div>
                      </div>
                      <ul className="booking-list">
                        {cancelled.map((booking) => (
                          <BookingRow
                            key={booking.id}
                            booking={booking}
                            onCancel={openCancelDialog}
                          />
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this registration?"
        description={
          cancelTarget
            ? `Your registration for “${cancelTarget.event.title}” will be cancelled. You can register again later if registration is still open.`
            : ''
        }
        confirmLabel="Cancel Registration"
        busyLabel="Cancelling…"
        busy={cancelBusy}
        error={cancelError}
        onConfirm={handleConfirmCancel}
        onCancel={closeCancelDialog}
      />
    </>
  );
}

export default function MyBookings({ onNotice }) {
  const { user, token, status, authError, logout, retrySession } = useAuth();

  const handleSessionExpired = useCallback(() => {
    logout();
    window.location.replace('#/login?next=%2Fmy-bookings');
  }, [logout]);

  if (status === 'loading') {
    return (
      <PageNotice
        eyebrow="My bookings"
        title="Checking your session"
        text="Please wait while we confirm your login."
      />
    );
  }

  if (status === 'error') {
    return (
      <PageNotice
        eyebrow="My bookings"
        title="We cannot check your session"
        text={authError || 'The server did not answer. Check that the backend is running.'}
        action={
          <button type="button" className="btn btn--primary" onClick={retrySession}>
            Try again
          </button>
        }
      />
    );
  }

  if (!user) {
    return (
      <PageNotice
        eyebrow="My bookings"
        title="Sign in required"
        text="This page needs a participant account. Redirecting you to the login page."
        action={
          <a className="btn btn--primary" href="#/login?next=%2Fmy-bookings">
            Go to login
          </a>
        }
      />
    );
  }

  if (user.role !== 'participant') {
    return (
      <PageNotice
        eyebrow="My bookings"
        title="My Bookings is for participant accounts"
        text={
          user.role === 'organizer'
            ? 'Organizer accounts cannot register for events as participants. Use your organizer dashboard to manage your events.'
            : 'Admin accounts do not take part in event registration.'
        }
        action={
          <div className="notice-actions">
            {user.role === 'organizer' ? (
              <a className="btn btn--primary" href="#/organizer">
                Open organizer dashboard
              </a>
            ) : (
              <a className="btn btn--primary" href="#/account">
                Go to My Account
              </a>
            )}
            <a className="btn btn--outline" href="#/explore">
              Explore Events
            </a>
          </div>
        }
      />
    );
  }

  return (
    <BookingsView
      key={user.id}
      token={token}
      onNotice={onNotice}
      onSessionExpired={handleSessionExpired}
    />
  );
}
