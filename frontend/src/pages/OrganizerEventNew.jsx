import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import OrganizerEventForm from '../components/OrganizerEventForm.jsx';

export default function OrganizerEventNew({ onNotice }) {
  const { logout } = useAuth();

  const handleSessionExpired = useCallback(() => {
    logout();
    window.location.replace('#/login?next=%2Forganizer%2Fevents%2Fnew');
  }, [logout]);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Organizer dashboard</p>
          <h1>Create a new event</h1>
          <p className="page-head-text">
            Add the event details. Save it as a draft or publish it now.
          </p>
        </div>
      </section>

      <section className="organizer-section" aria-label="Create event form">
        <div className="container">
          <div className="event-form-wrap">
            <div className="event-form-card">
              <h2>Event details</h2>
              <p className="auth-intro">
                All fields are required except the cover image. The cover image uploads after the
                event is created.
              </p>
              <OrganizerEventForm
                mode="create"
                onNotice={onNotice}
                onSessionExpired={handleSessionExpired}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
