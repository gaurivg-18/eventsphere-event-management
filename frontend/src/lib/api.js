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
