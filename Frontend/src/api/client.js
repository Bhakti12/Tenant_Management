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

async function apiRequest(path, { method = 'GET', body, includeMeta = false } = {}) {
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
    const code = payload?.error?.code || 'REQUEST_FAILED';

    if (
      response.status === 401 &&
      !path.startsWith('/auth/login') &&
      !path.startsWith('/auth/signup') &&
      !path.startsWith('/auth/me')
    ) {
      window.dispatchEvent(
        new CustomEvent('tm:session-revoked', {
          detail: { message },
        })
      );
    }

    const error = new Error(message);
    error.code = code;
    error.details = payload?.error?.details || null;
    error.statusCode = response.status;
    throw error;
  }

  if (includeMeta) {
    return {
      ...payload.data,
      meta: payload.meta,
    };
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

export const organizationApi = {
  getSettings: () => apiRequest('/organization/settings'),
  updateSettings: (slaTimeLimitMinutes) =>
    apiRequest('/organization/settings', {
      method: 'PATCH',
      body: { slaTimeLimitMinutes },
    }),
};

export const ticketApi = {
  assignees: () => apiRequest('/tickets/assignees'),
  list: (params = {}) => {
    const search = new URLSearchParams();
    if (params.status) search.set('status', params.status);
    if (params.priority) search.set('priority', params.priority);
    if (params.assigneeId) search.set('assigneeId', params.assigneeId);
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return apiRequest(`/tickets${qs ? `?${qs}` : ''}`, { includeMeta: true });
  },
  getById: (ticketId) => apiRequest(`/tickets/${ticketId}`),
  create: (data) => apiRequest('/tickets', { method: 'POST', body: data }),
  update: (ticketId, data) =>
    apiRequest(`/tickets/${ticketId}`, { method: 'PATCH', body: data }),
  addComment: (ticketId, message) =>
    apiRequest(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: { message },
    }),
};

export function createOrganizationEventSource() {
  const token = getStoredToken();
  const query = token ? `?token=${encodeURIComponent(token)}` : '';
  return new EventSource(`${API_BASE}/events${query}`, { withCredentials: true });
}
