import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError } from '../lib/api.js';
import { ArrowRightIcon } from '../components/Icons.jsx';

export default function Login({ next = '/account', onNotice }) {
  const { login, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // A signed-in user does not need the login form. Keep the original target.
  useEffect(() => {
    if (user) window.location.replace(`#${next}`);
  }, [user, next]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Email is required.';
    if (!password) nextErrors.password = 'Password is required.';
    setFieldErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      const loggedIn = await login(email, password);
      onNotice(`Welcome back, ${loggedIn.name.split(' ')[0]}.`);
      window.location.hash = `#${next}`;
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        if (error.fields) setFieldErrors(error.fields);
      } else {
        setFormError('Login failed. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  const registerHref =
    next && next !== '/account'
      ? `#/register?next=${encodeURIComponent(next)}`
      : '#/register';

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Welcome back</p>
          <h1>Log in to your EventSphere account</h1>
          <p className="page-head-text">
            Open your profile and check your organizer application from one place.
          </p>
        </div>
      </section>

      <section className="auth-section" aria-label="Login">
        <div className="container">
          <div className="auth-wrap">
            <div className="auth-card">
              <h2>Login</h2>
              <p className="auth-intro">
                Use the email and password from your registration.
              </p>

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                {formError && (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                )}

                <div className="field">
                  <label htmlFor="login-email">Email address</label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  />
                  {fieldErrors.email && (
                    <p id="login-email-error" className="field-error">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="login-password">Password</label>
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  />
                  {fieldErrors.password && (
                    <p id="login-password-error" className="field-error">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
                  {busy ? 'Logging in…' : 'Login'}
                  {!busy && <ArrowRightIcon width={17} height={17} />}
                </button>
              </form>

              <p className="auth-alt">
                New to EventSphere? <a href={registerHref}>Create an account</a>
              </p>
            </div>

            <aside className="auth-aside" aria-label="Your account">
              <p className="eyebrow">Your account</p>
              <h2>One account for every event</h2>
              <ul className="auth-points">
                <li>Your session stays active on this device with a secure token.</li>
                <li>Participants can apply to become organizers.</li>
                <li>Passwords are hashed. They are never stored as plain text.</li>
              </ul>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
