import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, fetchAdminUsers, updateAdminUserRole } from '../lib/api.js';
import { formatDate } from '../lib/format.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { SearchIcon } from '../components/Icons.jsx';

const ROLE_OPTIONS = ['participant', 'organizer', 'admin'];

export default function AdminUsers({ token, currentUserId, onNotice, onSessionExpired }) {
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [state, setState] = useState('loading');
  const [data, setData] = useState({ users: [], total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loadError, setLoadError] = useState('');
  const [roleEdits, setRoleEdits] = useState({});
  const [dialogTarget, setDialogTarget] = useState(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const requestId = useRef(0);

  // Debounce the search text so typing does not send a request per key.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = useCallback(
    async ({ quiet = false } = {}) => {
      const id = ++requestId.current;
      if (!quiet) setState('loading');
      setLoadError('');

      try {
        const result = await fetchAdminUsers(token, {
          q: query,
          role: roleFilter,
          page,
          limit: 10,
        });
        if (requestId.current !== id) return;
        setData({
          users: Array.isArray(result.users) ? result.users : [],
          total: result.total || 0,
          page: result.page || page,
          limit: result.limit || 10,
          totalPages: result.totalPages || 1,
        });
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
        const message =
          error instanceof ApiError ? error.message : 'Could not load users. Try again.';
        if (quiet) {
          setLoadError(message);
          setState('ready');
        } else {
          setLoadError(message);
          setState('error');
        }
      }
    },
    [token, query, roleFilter, page, onSessionExpired]
  );

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function openRoleDialog(user) {
    const nextRole = roleEdits[user.id];
    if (!nextRole || nextRole === user.role) return;
    setDialogError('');
    setDialogTarget({ user, nextRole });
  }

  function closeRoleDialog() {
    if (dialogBusy) return;
    setDialogTarget(null);
    setDialogError('');
  }

  async function handleConfirmRole() {
    if (!dialogTarget || dialogBusy) return;
    const { user, nextRole } = dialogTarget;
    setDialogBusy(true);
    setDialogError('');

    try {
      const result = await updateAdminUserRole(token, user.id, nextRole);
      setDialogTarget(null);
      setRoleEdits((current) => {
        const next = { ...current };
        delete next[user.id];
        return next;
      });
      onNotice(`${result.user.name} is now ${result.user.role}.`);
      await loadUsers({ quiet: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setDialogTarget(null);
        onNotice('This user was not found. The list has been refreshed.');
        await loadUsers({ quiet: true });
        return;
      }
      setDialogError(
        error instanceof ApiError ? error.message : 'Could not change the role. Try again.'
      );
    } finally {
      setDialogBusy(false);
    }
  }

  return (
    <>
      <div className="organizer-list-head admin-list-head">
        <div>
          <h2>Users</h2>
          <p>Search accounts, filter by role and change roles when it is safe.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <label className="filter-search admin-search">
          <span className="filter-search-icon" aria-hidden="true">
            <SearchIcon width={18} height={18} />
          </span>
          <span className="sr-only">Search users by name or email</span>
          <input
            type="search"
            placeholder="Search by name or email"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </label>

        <label className="admin-select">
          <span>Role</span>
          <select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All roles</option>
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </label>
      </div>

      {state === 'loading' && (
        <div className="organizer-state" role="status">
          <h2>Loading users</h2>
          <p>Please wait while we load accounts from the database.</p>
        </div>
      )}

      {state === 'forbidden' && (
        <div className="organizer-state" role="alert">
          <h2>Admin access is required</h2>
          <p>Only admin accounts can manage users.</p>
        </div>
      )}

      {state === 'error' && (
        <div className="organizer-state" role="alert">
          <h2>Could not load users</h2>
          <p>{loadError || 'The server did not answer. Try again.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => loadUsers()}>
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
                onClick={() => loadUsers()}
              >
                Try again
              </button>
            </div>
          )}

          <p className="results-bar admin-results-bar">
            <span>
              <strong>{data.total}</strong> user{data.total === 1 ? '' : 's'} found
            </span>
            <span>
              Page {data.page} of {data.totalPages}
            </span>
          </p>

          {data.users.length === 0 ? (
            <div className="empty-state organizer-empty">
              <h2>No users found</h2>
              <p>No account matches this search and role filter.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Joined</th>
                    <th scope="col">Change role</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((user) => {
                    const isSelf = user.id === currentUserId;
                    const selectedRole = roleEdits[user.id] ?? user.role;
                    const canChange = !isSelf && selectedRole !== user.role;

                    return (
                      <tr key={user.id}>
                        <td>
                          <strong>{user.name}</strong>
                          {isSelf && <span className="admin-self-tag"> (you)</span>}
                        </td>
                        <td className="admin-email-cell">{user.email}</td>
                        <td>
                          <span className={`role-badge role-badge--${user.role}`}>
                            {user.role}
                          </span>
                        </td>
                        <td>{formatDate(user.createdAt)}</td>
                        <td>
                          {isSelf ? (
                            <span className="admin-muted">You cannot change your own role.</span>
                          ) : (
                            <div className="admin-role-control">
                              <label className="sr-only" htmlFor={`role-${user.id}`}>
                                New role for {user.name}
                              </label>
                              <select
                                id={`role-${user.id}`}
                                value={selectedRole}
                                onChange={(event) =>
                                  setRoleEdits((current) => ({
                                    ...current,
                                    [user.id]: event.target.value,
                                  }))
                                }
                              >
                                {ROLE_OPTIONS.map((role) => (
                                  <option key={role} value={role}>
                                    {role}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="btn btn--small btn--outline"
                                disabled={!canChange}
                                onClick={() => openRoleDialog(user)}
                              >
                                Change
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="admin-pagination">
              <button
                type="button"
                className="btn btn--small btn--outline"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </button>
              <span>
                Page {data.page} of {data.totalPages}
              </span>
              <button
                type="button"
                className="btn btn--small btn--outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(dialogTarget)}
        title="Change this user's role?"
        description={
          dialogTarget
            ? `${dialogTarget.user.name} (${dialogTarget.user.email}) will change from ${dialogTarget.user.role} to ${dialogTarget.nextRole}.`
            : ''
        }
        confirmLabel="Change role"
        confirmTone="primary"
        busyLabel="Saving…"
        busy={dialogBusy}
        error={dialogError}
        onConfirm={handleConfirmRole}
        onCancel={closeRoleDialog}
      />
    </>
  );
}
