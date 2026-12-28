import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, fetchAdminApplications } from '../lib/api.js';
import { formatDate } from '../lib/format.js';

const FILTERS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

const STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

export default function AdminApplications({ token, onSessionExpired }) {
  const [filter, setFilter] = useState('pending');
  const [state, setState] = useState('loading');
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [loadError, setLoadError] = useState('');
  const requestId = useRef(0);

  const loadApplications = useCallback(
    async (status) => {
      const id = ++requestId.current;
      setState('loading');
      setLoadError('');
      try {
        const data = await fetchAdminApplications(token, status);
        if (requestId.current !== id) return;
        setApplications(Array.isArray(data.applications) ? data.applications : []);
        setCounts(data.counts || { pending: 0, approved: 0, rejected: 0 });
        setState('ready');
      } catch (error) {
        if (requestId.current !== id) return;
        if (error instanceof ApiError && error.status === 401) {
          onSessionExpired();
          return;
        }
        if (error instanceof ApiError && error.status === 403) {
          setState('forbidden');
          return;
        }
        setLoadError(
          error instanceof ApiError ? error.message : 'Could not load applications. Try again.'
        );
        setState('error');
      }
    },
    [token, onSessionExpired]
  );

  useEffect(() => {
    loadApplications(filter);
  }, [filter, loadApplications]);

  const totalAll = counts.pending + counts.approved + counts.rejected;

  return (
    <>
      <div className="organizer-list-head admin-list-head">
        <div>
          <h2>Organizer applications</h2>
          <p>Approve or reject applications from participants who want to host events.</p>
        </div>
      </div>

      <div className="filter-chips admin-filter-chips" role="group" aria-label="Application status filter">
        {FILTERS.map((item) => {
          const count = item.key === 'all' ? totalAll : counts[item.key] || 0;
          return (
            <button
              key={item.key}
              type="button"
              className={`chip${filter === item.key ? ' is-active' : ''}`}
              aria-pressed={filter === item.key}
              onClick={() => setFilter(item.key)}
            >
              {item.label} ({count})
            </button>
          );
        })}
      </div>

      {state === 'loading' && (
        <div className="organizer-state" role="status">
          <h2>Loading applications</h2>
          <p>Please wait while we load organizer applications.</p>
        </div>
      )}

      {state === 'forbidden' && (
        <div className="organizer-state" role="alert">
          <h2>Admin access is required</h2>
          <p>Only admin accounts can review organizer applications.</p>
        </div>
      )}

      {state === 'error' && (
        <div className="organizer-state" role="alert">
          <h2>Could not load applications</h2>
          <p>{loadError || 'The server did not answer. Try again.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => loadApplications(filter)}>
            Try again
          </button>
        </div>
      )}

      {state === 'ready' && applications.length === 0 && (
        <div className="empty-state organizer-empty">
          <h2>No applications here</h2>
          <p>
            {filter === 'pending'
              ? 'There are no pending organizer applications right now.'
              : 'No organizer applications match this filter.'}
          </p>
        </div>
      )}

      {state === 'ready' && applications.length > 0 && (
        <ul className="admin-list">
          {applications.map((application) => (
            <li key={application.id} className="admin-card">
              <div className="admin-card-main">
                <div className="organizer-event-badges">
                  <span className={`status-badge status-badge--${application.status}`}>
                    {STATUS_LABELS[application.status] || application.status}
                  </span>
                  <span className="organizer-category">
                    Applicant role: {application.applicant.role}
                  </span>
                </div>
                <h3 className="admin-card-title">{application.organizationName}</h3>
                <p className="admin-card-sub">
                  {application.applicant.name} · {application.applicant.email}
                </p>
                <p className="admin-card-meta">
                  Sent on {formatDate(application.createdAt)}
                  {application.reviewedAt && ` · Reviewed on ${formatDate(application.reviewedAt)}`}
                </p>
              </div>
              <div className="admin-card-actions">
                <a
                  className="btn btn--small btn--outline"
                  href={`#/admin/applications/${application.id}`}
                >
                  View details
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
