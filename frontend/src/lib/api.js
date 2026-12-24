const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, fields = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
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
