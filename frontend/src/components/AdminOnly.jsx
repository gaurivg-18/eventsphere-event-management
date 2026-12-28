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

function currentAdminPath() {
  const current = window.location.hash.replace(/^#/, '') || '/admin';
  if (current.startsWith('/admin')) return current;
  return '/admin';
}

// Frontend gate for admin pages. The backend still checks the token and the
// admin role on every admin API call. This gate only controls which page the
// user sees.
export default function AdminOnly({ children }) {
  const { user, status, authError, retrySession } = useAuth();

  // Guests go to login. The login page sends them back to the same page.
  useEffect(() => {
    if (status === 'ready' && !user) {
      window.location.replace(`#/login?next=${encodeURIComponent(currentAdminPath())}`);
    }
  }, [status, user]);

  if (status === 'loading') {
    return (
      <NoticePage
        eyebrow="Admin dashboard"
        title="Checking your session"
        text="Please wait while we confirm your login."
      />
    );
  }

  if (status === 'error') {
    return (
      <NoticePage
        eyebrow="Admin dashboard"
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
        eyebrow="Admin dashboard"
        title="Sign in required"
        text="This page needs an admin account. Redirecting you to the login page."
        action={
          <a
            className="btn btn--primary"
            href={`#/login?next=${encodeURIComponent(currentAdminPath())}`}
          >
            Go to login
          </a>
        }
      />
    );
  }

  if (user.role !== 'admin') {
    const isOrganizer = user.role === 'organizer';

    return (
      <NoticePage
        eyebrow="Admin dashboard"
        title="Admin access is required"
        text={
          isOrganizer
            ? 'Your organizer account cannot open the admin dashboard. Use your organizer dashboard to manage your events.'
            : 'Your participant account cannot open the admin dashboard. Only admin accounts can review applications and manage users and events.'
        }
        action={
          <div className="notice-actions">
            {isOrganizer ? (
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

  return children;
}
