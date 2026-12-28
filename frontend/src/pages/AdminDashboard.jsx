import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError, fetchAdminOverview } from '../lib/api.js';
import { formatDate, formatTime } from '../lib/format.js';
import AdminNav from '../components/AdminNav.jsx';
import AdminApplications from './AdminApplications.jsx';
import AdminApplicationDetail from './AdminApplicationDetail.jsx';
import AdminUsers from './AdminUsers.jsx';
import AdminEvents from './AdminEvents.jsx';

const STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  published: 'Published',
  draft: 'Draft',
  registered: 'Registered',
  cancelled: 'Cancelled',
};

function AdminStat({ label, value, note = '', tone = '' }) {
  return (
    <div className={`organizer-stat admin-stat${tone ? ` organizer-stat--${tone}` : ''}`}>
      <span className="organizer-stat-label">{label}</span>
      <strong className="organizer-stat-value">{value}</strong>
      {note && <span className="admin-stat-note">{note}</span>}
    </div>
  );
}

function ActivityPanel({ title, children }) {
  return (
    <div className="admin-panel">
      <h3 className="admin-panel-title">{title}</h3>
      {children}
    </div>
  );
}

function Overview({ token, onSessionExpired }) {
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');

  const loadOverview = useCallback(async () => {
    setState('loading');
    setLoadError('');
    try {
      const result = await fetchAdminOverview(token);
      setData(result);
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
      setLoadError(
        error instanceof ApiError ? error.message : 'Could not load the admin overview. Try again.'
      );
      setState('error');
    }
  }, [token, onSessionExpired]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (state === 'loading') {
    return (
      <div className="organizer-state" role="status">
        <h2>Loading the admin overview</h2>
        <p>Please wait while we load platform statistics from the database.</p>
      </div>
    );
  }

  if (state === 'forbidden') {
    return (
      <div className="organizer-state" role="alert">
        <h2>Admin access is required</h2>
        <p>Only admin accounts can view the admin dashboard.</p>
        <a className="btn btn--primary" href="#/account">
          Go to My Account
        </a>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="organizer-state" role="alert">
        <h2>Could not load the admin overview</h2>
        <p>{loadError || 'The server did not answer. Try again.'}</p>
        <button type="button" className="btn btn--primary" onClick={loadOverview}>
          Try again
        </button>
      </div>
    );
  }

  const { stats, recent } = data;

  return (
    <>
      <div className="organizer-stats admin-stats">
        <AdminStat label="Total users" value={stats.totalUsers} />
        <AdminStat label="Participants" value={stats.participants} />
        <AdminStat label="Organizers" value={stats.organizers} />
        <AdminStat label="Admins" value={stats.admins} />
        <AdminStat label="Pending applications" value={stats.pendingApplications} tone="draft" />
        <AdminStat label="Published events" value={stats.publishedEvents} tone="published" />
        <AdminStat label="Draft events" value={stats.draftEvents} tone="draft" />
        <AdminStat
          label="Registrations"
          value={stats.registrations}
          note={`${stats.activeRegistrations} active`}
        />
      </div>

      <div className="admin-activity-grid">
        <ActivityPanel title="Recent applications">
          {recent.applications.length === 0 ? (
            <p className="admin-muted">No organizer applications yet.</p>
          ) : (
            <ul className="admin-activity-list">
              {recent.applications.map((application) => (
                <li key={application.id}>
                  <div>
                    <a
                      className="admin-activity-link"
                      href={`#/admin/applications/${application.id}`}
                    >
                      {application.organizationName}
                    </a>
                    <span className="admin-activity-sub">
                      {application.applicant.name} · {formatDate(application.createdAt)}
                    </span>
                  </div>
                  <span
                    className={`status-badge status-badge--${application.status}`}
                  >
                    {STATUS_LABELS[application.status] || application.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ActivityPanel>

        <ActivityPanel title="Recent events">
          {recent.events.length === 0 ? (
            <p className="admin-muted">No events yet.</p>
          ) : (
            <ul className="admin-activity-list">
              {recent.events.map((event) => (
                <li key={event.id}>
                  <div>
                    <span className="admin-activity-title">{event.title}</span>
                    <span className="admin-activity-sub">
                      {event.organizer.organizationName || event.organizer.name} ·{' '}
                      {formatDate(event.createdAt)}
                    </span>
                  </div>
                  <span className={`status-badge status-badge--${event.status}`}>
                    {STATUS_LABELS[event.status] || event.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ActivityPanel>

        <ActivityPanel title="Recent users">
          {recent.users.length === 0 ? (
            <p className="admin-muted">No users yet.</p>
          ) : (
            <ul className="admin-activity-list">
              {recent.users.map((user) => (
                <li key={user.id}>
                  <div>
                    <span className="admin-activity-title">{user.name}</span>
                    <span className="admin-activity-sub">{user.email}</span>
                  </div>
                  <span className={`role-badge role-badge--${user.role}`}>{user.role}</span>
                </li>
              ))}
            </ul>
          )}
        </ActivityPanel>

        <ActivityPanel title="Recent registrations">
          {recent.registrations.length === 0 ? (
            <p className="admin-muted">No registrations yet.</p>
          ) : (
            <ul className="admin-activity-list">
              {recent.registrations.map((item) => (
                <li key={item.id}>
                  <div>
                    <span className="admin-activity-title">{item.eventTitle}</span>
                    <span className="admin-activity-sub">
                      {item.participantName} · {formatDate(item.registeredAt)}{' '}
                      {formatTime(item.registeredAt)}
                    </span>
                  </div>
                  <span className={`status-badge status-badge--${item.status}`}>
                    {STATUS_LABELS[item.status] || item.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ActivityPanel>
      </div>
    </>
  );
}

export default function AdminDashboard({ section = 'overview', applicationId = null, onNotice }) {
  const { user, token, logout } = useAuth();

  const handleSessionExpired = useCallback(() => {
    logout();
    window.location.replace('#/login?next=%2Fadmin');
  }, [logout]);

  const activeSection = section === 'application' ? 'applications' : section;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Admin dashboard</p>
          <h1>EventSphere administration</h1>
          <p className="page-head-text">
            Review organizer applications, manage user roles and keep events in order.
            Signed in as {user.name}.
          </p>
        </div>
      </section>

      <section className="organizer-section admin-section" aria-label="Admin dashboard">
        <div className="container">
          <AdminNav active={activeSection} />

          {section === 'overview' && (
            <Overview token={token} onSessionExpired={handleSessionExpired} />
          )}

          {section === 'applications' && (
            <AdminApplications token={token} onNotice={onNotice} onSessionExpired={handleSessionExpired} />
          )}

          {section === 'application' && (
            <AdminApplicationDetail
              token={token}
              applicationId={applicationId}
              onNotice={onNotice}
              onSessionExpired={handleSessionExpired}
            />
          )}

          {section === 'users' && (
            <AdminUsers
              token={token}
              currentUserId={user.id}
              onNotice={onNotice}
              onSessionExpired={handleSessionExpired}
            />
          )}

          {section === 'events' && (
            <AdminEvents token={token} onNotice={onNotice} onSessionExpired={handleSessionExpired} />
          )}
        </div>
      </section>
    </>
  );
}
