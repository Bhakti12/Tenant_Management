const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'tm_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiRequest(path, { method = 'GET', body } = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const message = payload?.message || 'Request failed';
    const error = new Error(message);
    error.code = payload?.error?.code || 'REQUEST_FAILED';
    error.details = payload?.error?.details || null;
    error.statusCode = response.status;
    throw error;
  }

  return payload.data;
}

export const authApi = {
  signup: (data) => apiRequest('/auth/signup', { method: 'POST', body: data }),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: data }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
};

export const memberApi = {
  list: () => apiRequest('/members'),
  add: (data) => apiRequest('/members', { method: 'POST', body: data }),
  updateRole: (memberId, role) =>
    apiRequest(`/members/${memberId}/role`, { method: 'PATCH', body: { role } }),
  updatePermissions: (memberId, permissions) =>
    apiRequest(`/members/${memberId}/permissions`, {
      method: 'PUT',
      body: { permissions },
    }),
  remove: (memberId) => apiRequest(`/members/${memberId}`, { method: 'DELETE' }),
};
