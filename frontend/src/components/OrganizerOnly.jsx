import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

function NoticePage({ eyebrow, title, text, action }) {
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

function currentOrganizerPath() {
  const current = window.location.hash.replace(/^#/, '') || '/organizer';
  if (current.startsWith('/organizer')) return current;
  return '/organizer';
}

// Frontend gate for organizer pages. The backend still checks the token and
// the organizer role on every organizer API call. This gate only controls
// which page the user sees.
export default function OrganizerOnly({ children }) {
  const { user, status, authError, retrySession } = useAuth();

  // Guests go to login. The login page sends them back to the same page.
  useEffect(() => {
    if (status === 'ready' && !user) {
      window.location.replace(
        `#/login?next=${encodeURIComponent(currentOrganizerPath())}`
      );
    }
  }, [status, user]);

  if (status === 'loading') {
    return (
      <NoticePage
        eyebrow="Organizer dashboard"
        title="Checking your session"
        text="Please wait while we confirm your login."
      />
    );
  }

  if (status === 'error') {
    return (
      <NoticePage
        eyebrow="Organizer dashboard"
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
      <NoticePage
        eyebrow="Organizer dashboard"
        title="Sign in required"
        text="This page needs an organizer account. Redirecting you to the login page."
        action={
          <a
            className="btn btn--primary"
            href={`#/login?next=${encodeURIComponent(currentOrganizerPath())}`}
          >
            Go to login
          </a>
        }
      />
    );
  }

  if (user.role !== 'organizer') {
    const isParticipant = user.role === 'participant';

    return (
      <NoticePage
        eyebrow="Organizer dashboard"
        title={isParticipant ? 'Organizer access is not active' : 'Organizer tools are for organizer accounts'}
        text={
          isParticipant
            ? 'Organizer tools are only for approved organizers. Your account is a participant account. Send an organizer application from your account page and wait for an admin to approve it.'
            : 'Your admin account cannot open the organizer dashboard. Use your account page for admin information.'
        }
        action={
          <div className="notice-actions">
            <a className="btn btn--primary" href="#/account">
              Go to My Account
            </a>
            <a className="btn btn--outline" href="#/explore">
              Explore Events
            </a>
          </div>
        }
      />
    );
  }

  return children;
}
