import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError } from '../lib/api.js';
import { ArrowRightIcon } from '../components/Icons.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Register({ next = '/account', onNotice }) {
  const { register, user } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // A signed-in user does not need the registration form. Keep the original target.
  useEffect(() => {
    if (user) window.location.replace(`#${next}`);
  }, [user, next]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    const nextErrors = {};
    if (trimmedName.length < 2) nextErrors.name = 'Name must be at least 2 characters.';
    if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.';
    if (password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    else if (new TextEncoder().encode(password).length > 72) {
      nextErrors.password = 'Password must be 72 characters or fewer.';
    }
    if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.';

    setFieldErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      // Only these three fields are sent. The server sets the role.
      const created = await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      onNotice(`Your account is ready, ${created.name.split(' ')[0]}. You are logged in.`);
      window.location.hash = `#${next}`;
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        if (error.fields) setFieldErrors(error.fields);
      } else {
        setFormError('Registration failed. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  const loginHref =
    next && next !== '/account' ? `#/login?next=${encodeURIComponent(next)}` : '#/login';

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Join EventSphere</p>
          <h1>Create your participant account</h1>
          <p className="page-head-text">
            Register in a few seconds. You can apply for organizer access after login.
          </p>
        </div>
      </section>

      <section className="auth-section" aria-label="Registration">
        <div className="container">
          <div className="auth-wrap">
            <div className="auth-card">
              <h2>Register</h2>
              <p className="auth-intro">Fill in your details to create the account.</p>

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                {formError && (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                )}

                <div className="field">
                  <label htmlFor="register-name">Full name</label>
                  <input
                    id="register-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
                  />
                  {fieldErrors.name && (
                    <p id="register-name-error" className="field-error">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="register-email">Email address</label>
                  <input
                    id="register-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                  />
                  {fieldErrors.email && (
                    <p id="register-email-error" className="field-error">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="register-password">Password</label>
                  <input
                    id="register-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? 'register-password-error' : 'register-password-hint'
                    }
                  />
                  {fieldErrors.password ? (
                    <p id="register-password-error" className="field-error">
                      {fieldErrors.password}
                    </p>
                  ) : (
                    <p id="register-password-hint" className="field-hint">
                      Use 8 or more characters.
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="register-confirm">Confirm password</label>
                  <input
                    id="register-confirm"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Type the password again"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={
                      fieldErrors.confirmPassword ? 'register-confirm-error' : undefined
                    }
                  />
                  {fieldErrors.confirmPassword && (
                    <p id="register-confirm-error" className="field-error">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>

                <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
                  {busy ? 'Creating account…' : 'Create account'}
                  {!busy && <ArrowRightIcon width={17} height={17} />}
                </button>
              </form>

              <p className="auth-alt">
                Already have an account? <a href={loginHref}>Login</a>
              </p>
            </div>

            <aside className="auth-aside" aria-label="How accounts work">
              <p className="eyebrow">How accounts work</p>
              <h2>From participant to organizer</h2>
              <ol className="auth-steps">
                <li>
                  <strong>Create an account.</strong> New accounts always start with the
                  participant role.
                </li>
                <li>
                  <strong>Apply as an organizer.</strong> Send your organization name and
                  reason from your account page.
                </li>
                <li>
                  <strong>Wait for review.</strong> An admin reviews each application.
                  Approved organizers can then use the organizer dashboard.
                </li>
              </ol>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
