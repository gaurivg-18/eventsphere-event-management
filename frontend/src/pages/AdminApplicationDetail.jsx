import { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  approveOrganizerApplication,
  fetchAdminApplication,
  rejectOrganizerApplication,
} from '../lib/api.js';
import { formatDate, formatTime } from '../lib/format.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

function formatDateTime(iso) {
  if (!iso) return '';
  return `${formatDate(iso)} at ${formatTime(iso)}`;
}

export default function AdminApplicationDetail({
  token,
  applicationId,
  onNotice,
  onSessionExpired,
}) {
  const [state, setState] = useState('loading');
  const [application, setApplication] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [dialog, setDialog] = useState(null); // 'approve' | 'reject'
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState('');

  const loadApplication = useCallback(async () => {
    setState('loading');
    setLoadError('');
    try {
      const data = await fetchAdminApplication(token, applicationId);
      setApplication(data.application);
      setState('ready');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setState('not-found');
        return;
      }
      if (error instanceof ApiError && error.status === 403) {
        setState('forbidden');
        return;
      }
      setLoadError(
        error instanceof ApiError ? error.message : 'Could not load the application. Try again.'
      );
      setState('error');
    }
  }, [token, applicationId, onSessionExpired]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  function openDialog(decision) {
    setDialogError('');
    setDialog(decision);
  }

  function closeDialog() {
    if (busy) return;
    setDialog(null);
    setDialogError('');
  }

  async function handleConfirm() {
    if (!dialog || busy) return;
    const decision = dialog;
    setBusy(true);
    setDialogError('');

    try {
      const result =
        decision === 'approve'
          ? await approveOrganizerApplication(token, applicationId)
          : await rejectOrganizerApplication(token, applicationId);

      setApplication(result.application);
      setDialog(null);
      onNotice(
        decision === 'approve'
          ? 'Application approved. The applicant is now an organizer.'
          : 'Application rejected.'
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        setDialog(null);
        onNotice(error.message);
        await loadApplication();
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setDialog(null);
        onNotice('This application was not found.');
        await loadApplication();
        return;
      }
      setDialogError(
        error instanceof ApiError ? error.message : 'Could not save the review. Try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="admin-back">
        <a href="#/admin/applications">← Back to applications</a>
      </p>

      {state === 'loading' && (
        <div className="organizer-state" role="status">
          <h2>Loading application</h2>
          <p>Please wait while we load the application details.</p>
        </div>
      )}

      {state === 'not-found' && (
        <div className="organizer-state" role="alert">
          <h2>Application not found</h2>
          <p>This application does not exist or was removed.</p>
          <a className="btn btn--primary" href="#/admin/applications">
            Back to applications
          </a>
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
          <h2>Could not load the application</h2>
          <p>{loadError || 'The server did not answer. Try again.'}</p>
          <button type="button" className="btn btn--primary" onClick={loadApplication}>
            Try again
          </button>
        </div>
      )}

      {state === 'ready' && application && (
        <div className="admin-detail">
          <div className="admin-card admin-detail-card">
            <div className="organizer-event-badges">
              <span className={`status-badge status-badge--${application.status}`}>
                {STATUS_LABELS[application.status] || application.status}
              </span>
              <span className="organizer-category">Application #{application.id}</span>
            </div>
            <h2 className="admin-card-title">{application.organizationName}</h2>

            <dl className="admin-facts">
              <div>
                <dt>Applicant</dt>
                <dd>{application.applicant.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{application.applicant.email}</dd>
              </div>
              <div>
                <dt>Current role</dt>
                <dd>{application.applicant.role}</dd>
              </div>
              <div>
                <dt>Sent</dt>
                <dd>{formatDateTime(application.createdAt)}</dd>
              </div>
              <div>
                <dt>Reviewed</dt>
                <dd>
                  {application.reviewedAt
                    ? formatDateTime(application.reviewedAt)
                    : 'Not reviewed yet'}
                </dd>
              </div>
              <div>
                <dt>Reviewed by</dt>
                <dd>{application.reviewer ? application.reviewer.name : '—'}</dd>
              </div>
            </dl>

            <div className="admin-reason">
              <h3>Reason for applying</h3>
              <p>{application.reason}</p>
            </div>

            {application.status === 'pending' && (
              <div className="admin-review-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => openDialog('approve')}
                >
                  Approve application
                </button>
                <button
                  type="button"
                  className="btn btn--danger-outline"
                  onClick={() => openDialog('reject')}
                >
                  Reject application
                </button>
              </div>
            )}

            {application.status !== 'pending' && (
              <p className="admin-muted">
                This application was already reviewed. The decision cannot be changed.
              </p>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(dialog)}
        title={dialog === 'approve' ? 'Approve this application?' : 'Reject this application?'}
        description={
          !application
            ? ''
            : dialog === 'approve'
              ? `${application.applicant.name} will become an organizer and can open the organizer dashboard. This changes the account role in the database.`
              : `${application.applicant.name} will not become an organizer. The role stays unchanged. The applicant can send a new application later.`
        }
        confirmLabel={dialog === 'approve' ? 'Approve' : 'Reject'}
        confirmTone={dialog === 'approve' ? 'primary' : 'danger'}
        busyLabel={dialog === 'approve' ? 'Approving…' : 'Rejecting…'}
        busy={busy}
        error={dialogError}
        onConfirm={handleConfirm}
        onCancel={closeDialog}
      />
    </>
  );
}
