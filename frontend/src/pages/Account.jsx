import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError, applyAsOrganizer, fetchOrganizerApplication } from '../lib/api.js';
import { firstName, formatDate, getInitials } from '../lib/format.js';
import { ArrowRightIcon } from '../components/Icons.jsx';

const ROLE_COPY = {
  participant: {
    label: 'Participant',
    title: 'Participant account',
    text: 'Register for published events, manage your bookings and apply to become an organizer.',
  },
  organizer: {
    label: 'Organizer',
    title: 'Organizer account',
    text: 'Your organizer access is approved. Create and manage your events from the organizer dashboard.',
  },
  admin: {
    label: 'Admin',
    title: 'Admin account',
    text: 'Review organizer applications and manage users and events from the admin dashboard.',
  },
};

function SessionNotice({ eyebrow, title, text, action }) {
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
          <div className="auth-card auth-card--narrow">
            {action}
          </div>
        </div>
      </section>
    </>
  );
}

function OrganizerApplicationPanel({ token, onNotice, onSessionExpired }) {
  const [application, setApplication] = useState(null);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [reason, setReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadApplication = useCallback(async () => {
    setLoadState('loading');
    setLoadError('');
    try {
      const data = await fetchOrganizerApplication(token);
      setApplication(data.application);
      setLoadState('ready');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      setLoadError(error?.message || 'Could not load your application.');
      setLoadState('error');
    }
  }, [token, onSessionExpired]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    const trimmedName = organizationName.trim();
    const trimmedReason = reason.trim();
    const nextErrors = {};
    if (trimmedName.length < 2) {
      nextErrors.organizationName = 'Organization name must be at least 2 characters.';
    }
    if (trimmedReason.length < 10) {
      nextErrors.reason = 'Reason must be at least 10 characters.';
    }
    setFieldErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      const data = await applyAsOrganizer(token, {
        organizationName: trimmedName,
        reason: trimmedReason,
      });
      setApplication(data.application);
      setOrganizationName('');
      setReason('');
      onNotice('Your organizer application was submitted.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      if (error instanceof ApiError) {
        setFormError(error.message);
        if (error.fields) setFieldErrors(error.fields);
        if (error.status === 409) loadApplication();
      } else {
        setFormError('Could not submit your application. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account-card">
      <p className="eyebrow">Organizer access</p>
      <h2>Become an organizer</h2>
      <p className="account-text">
        Organizers can host events on EventSphere. Send an application and an admin
        will review it.
      </p>

      {loadState === 'loading' && (
        <p className="account-muted" role="status">
          Loading your application…
        </p>
      )}

      {loadState === 'error' && (
        <div className="form-error" role="alert">
          {loadError}{' '}
          <button type="button" className="text-btn text-btn--inline" onClick={loadApplication}>
            Try again
          </button>
        </div>
      )}

      {loadState === 'ready' && application?.status === 'pending' && (
        <div className="status-card status-card--pending" role="status">
          <strong>Application pending</strong>
          <p>Organization: {application.organizationName}</p>
          <p>
            Sent on {formatDate(application.createdAt)}. An admin will review it. You
            cannot send another application while this one is pending.
          </p>
        </div>
      )}

      {loadState === 'ready' && application?.status === 'approved' && (
        <div className="status-card status-card--approved" role="status">
          <strong>Application approved</strong>
          <p>Organization: {application.organizationName}</p>
          <p>
            Your organizer access is active. Log out and log in again if the organizer
            dashboard link is not visible yet.
          </p>
        </div>
      )}

      {loadState === 'ready' && (application === null || application.status === 'rejected') && (
        <>
          {application?.status === 'rejected' && (
            <div className="status-card status-card--rejected" role="status">
              <strong>Last application not approved</strong>
              <p>You can send a new application below.</p>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}

            <div className="field">
              <label htmlFor="apply-organization">Organization name</label>
              <input
                id="apply-organization"
                name="organizationName"
                type="text"
                autoComplete="organization"
                placeholder="Your club, company or group"
                value={organizationName}
                onChange={(event) => setOrganizationName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.organizationName)}
                aria-describedby={
                  fieldErrors.organizationName ? 'apply-organization-error' : undefined
                }
              />
              {fieldErrors.organizationName && (
                <p id="apply-organization-error" className="field-error">
                  {fieldErrors.organizationName}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="apply-reason">Why do you want to organize events?</label>
              <textarea
                id="apply-reason"
                name="reason"
                rows={5}
                placeholder="Tell us about your events and your audience. Use 10 characters or more."
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                aria-invalid={Boolean(fieldErrors.reason)}
                aria-describedby={fieldErrors.reason ? 'apply-reason-error' : undefined}
              />
              {fieldErrors.reason && (
                <p id="apply-reason-error" className="field-error">
                  {fieldErrors.reason}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? 'Sending application…' : 'Submit application'}
              {!busy && <ArrowRightIcon width={17} height={17} />}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

function AccountView({ user, token, onNotice, onLogout }) {
  const role = ROLE_COPY[user.role] || ROLE_COPY.participant;

  function handleLogout() {
    onLogout();
    onNotice('You are logged out.');
    window.location.hash = '#/';
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">My account</p>
          <h1>Welcome, {firstName(user.name)}</h1>
          <p className="page-head-text">
            This is your EventSphere space. Your role controls what you can do.
          </p>
        </div>
      </section>

      <section className="auth-section" aria-label="Account details">
        <div className="container">
          <div className="auth-wrap">
            <aside className="auth-card profile-card" aria-label="Profile">
              <span className="profile-avatar" aria-hidden="true">
                {getInitials(user.name)}
              </span>
              <h2 className="profile-name">{user.name}</h2>
              <p className="profile-email">{user.email}</p>
              <span className={`role-badge role-badge--${user.role}`}>{role.label}</span>

              <dl className="profile-facts">
                <div>
                  <dt>Account role</dt>
                  <dd>{user.role}</dd>
                </div>
                <div>
                  <dt>Member since</dt>
                  <dd>{formatDate(user.createdAt)}</dd>
                </div>
              </dl>

              <button type="button" className="btn btn--outline btn--block" onClick={handleLogout}>
                Logout
              </button>
            </aside>

            <div className="account-main">
              {user.role === 'participant' && (
                <div className="account-card">
                  <p className="eyebrow">My bookings</p>
                  <h2>Your event registrations</h2>
                  <p className="account-text">
                    See the events you registered for, view event details or cancel a
                    registration.
                  </p>
                  <div className="notice-actions">
                    <a className="btn btn--primary" href="#/my-bookings">
                      Open My Bookings
                      <ArrowRightIcon width={17} height={17} />
                    </a>
                  </div>
                </div>
              )}

              {user.role === 'participant' && (
                <OrganizerApplicationPanel
                  token={token}
                  onNotice={onNotice}
                  onSessionExpired={onLogout}
                />
              )}

              {user.role !== 'participant' && (
                <div className="account-card">
                  <p className="eyebrow">Your role</p>
                  <h2>{role.title}</h2>
                  <p className="account-text">{role.text}</p>
                  <div className="status-card status-card--approved">
                    <strong>{role.label} access is active</strong>
                    <p>
                      The role comes from the database. The frontend cannot change it.
                    </p>
                  </div>
                  {user.role === 'organizer' && (
                    <div className="notice-actions">
                      <a className="btn btn--primary" href="#/organizer">
                        Open organizer dashboard
                        <ArrowRightIcon width={17} height={17} />
                      </a>
                    </div>
                  )}
                  {user.role === 'admin' && (
                    <div className="notice-actions">
                      <a className="btn btn--primary" href="#/admin">
                        Open admin dashboard
                        <ArrowRightIcon width={17} height={17} />
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="account-card account-card--soft">
                <h2>Find your next event</h2>
                <p className="account-text">
                  Search published events, filter by category and open an event to register.
                </p>
                <a className="link-arrow" href="#/explore">
                  Explore Events
                  <ArrowRightIcon width={16} height={16} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default function Account({ onNotice }) {
  const { user, token, status, authError, logout, retrySession } = useAuth();

  if (status === 'loading') {
    return (
      <SessionNotice
        eyebrow="My account"
        title="Checking your session"
        text="Please wait while we confirm your login."
      />
    );
  }

  if (status === 'error') {
    return (
      <SessionNotice
        eyebrow="My account"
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
      <SessionNotice
        eyebrow="My account"
        title="Sign in required"
        text="This page needs an account. Redirecting you to the login page."
        action={
          <a className="btn btn--primary" href="#/login?next=%2Faccount">
            Go to login
          </a>
        }
      />
    );
  }

  return <AccountView user={user} token={token} onNotice={onNotice} onLogout={logout} />;
}
