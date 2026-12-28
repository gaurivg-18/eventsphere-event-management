const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, fields = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

async function request(path, { method = 'GET', body, token, contentType } = {}) {
  const headers = { Accept: 'application/json' };
  let requestBody;

  if (body !== undefined) {
    if (contentType) {
      // Raw body, for example image bytes. The caller sets the Content-Type.
      headers['Content-Type'] = contentType;
      requestBody = body;
    } else {
      headers['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(body);
    }
  }

  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: requestBody,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    // A gateway error without a JSON body (for example a dev proxy that cannot
    // reach the API) means the server is unavailable, the same as status 0.
    if (data === null && response.status >= 500) {
      throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
    }
    throw new ApiError(
      data?.error || `Request failed with status ${response.status}`,
      response.status,
      data?.fields || null
    );
  }

  return data;
}

export function checkApiHealth() {
  return request('/api/health');
}

export function registerUser(payload) {
  return request('/api/auth/register', { method: 'POST', body: payload });
}

// Public event discovery APIs (published events only).
export function fetchPublicEvents({ q = '', category = '' } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category && category !== 'all') params.set('category', category);
  const search = params.toString();
  return request(`/api/events${search ? `?${search}` : ''}`);
}

export function fetchPublicEvent(eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}`);
}

// Participant registration APIs. The participant comes from the Bearer token
// on the server. No participant id is sent by the frontend.
export function fetchMyRegistrations(token) {
  return request('/api/users/me/registrations', { token });
}

export function registerForEvent(token, eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}/register`, {
    method: 'POST',
    token,
  });
}

export function cancelEventRegistration(token, eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}/register`, {
    method: 'DELETE',
    token,
  });
}

export function loginUser(payload) {
  return request('/api/auth/login', { method: 'POST', body: payload });
}

export function fetchCurrentUser(token) {
  return request('/api/auth/me', { token });
}

export function applyAsOrganizer(token, payload) {
  return request('/api/organizer/apply', { method: 'POST', body: payload, token });
}

export function fetchOrganizerApplication(token) {
  return request('/api/organizer/application', { token });
}

// Organizer event APIs. Ownership always comes from the Bearer token on the
// server. No organizer id is sent by the frontend.
export function fetchOrganizerEvents(token) {
  return request('/api/organizer/events', { token });
}

export function fetchOrganizerEvent(token, eventId) {
  return request(`/api/organizer/events/${encodeURIComponent(eventId)}`, { token });
}

export function createOrganizerEvent(token, payload) {
  return request('/api/organizer/events', { method: 'POST', body: payload, token });
}

export function updateOrganizerEvent(token, eventId, payload) {
  return request(`/api/organizer/events/${encodeURIComponent(eventId)}`, {
    method: 'PATCH',
    body: payload,
    token,
  });
}

export function deleteOrganizerEvent(token, eventId) {
  return request(`/api/organizer/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    token,
  });
}

// Sends the raw image bytes, not multipart form data. The Content-Type must
// match the real image format (image/jpeg, image/png or image/webp).
export function uploadEventImage(token, eventId, file, contentType) {
  return request(`/api/organizer/events/${encodeURIComponent(eventId)}/image`, {
    method: 'POST',
    body: file,
    token,
    contentType,
  });
}

// Admin APIs. The server checks the admin role from the database on every call.
export function fetchAdminOverview(token) {
  return request('/api/admin/overview', { token });
}

export function fetchAdminApplications(token, status = 'all') {
  const params = new URLSearchParams();
  if (status && status !== 'all') params.set('status', status);
  const search = params.toString();
  return request(`/api/admin/applications${search ? `?${search}` : ''}`, { token });
}

export function fetchAdminApplication(token, applicationId) {
  return request(`/api/admin/applications/${encodeURIComponent(applicationId)}`, { token });
}

export function approveOrganizerApplication(token, applicationId) {
  return request(`/api/admin/applications/${encodeURIComponent(applicationId)}/approve`, {
    method: 'POST',
    token,
  });
}

export function rejectOrganizerApplication(token, applicationId) {
  return request(`/api/admin/applications/${encodeURIComponent(applicationId)}/reject`, {
    method: 'POST',
    token,
  });
}

export function fetchAdminUsers(token, { q = '', role = '', page = 1, limit = 10 } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (role && role !== 'all') params.set('role', role);
  params.set('page', String(page));
  params.set('limit', String(limit));
  return request(`/api/admin/users?${params.toString()}`, { token });
}

export function updateAdminUserRole(token, userId, role) {
  return request(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
    method: 'PATCH',
    body: { role },
    token,
  });
}

export function fetchAdminEvents(
  token,
  { q = '', category = '', status = '', organizer = '', page = 1, limit = 10 } = {}
) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category && category !== 'all') params.set('category', category);
  if (status && status !== 'all') params.set('status', status);
  if (organizer) params.set('organizer', organizer);
  params.set('page', String(page));
  params.set('limit', String(limit));
  return request(`/api/admin/events?${params.toString()}`, { token });
}

export function fetchAdminEvent(token, eventId) {
  return request(`/api/admin/events/${encodeURIComponent(eventId)}`, { token });
}

export function updateAdminEventStatus(token, eventId, status) {
  return request(`/api/admin/events/${encodeURIComponent(eventId)}/status`, {
    method: 'PATCH',
    body: { status },
    token,
  });
}

export function deleteAdminEvent(token, eventId) {
  return request(`/api/admin/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    token,
  });
}
