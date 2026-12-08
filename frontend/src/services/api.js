const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Sends a JSON HTTP request to the SwiftParcel Express API using VITE_API_URL.
 * Automatically attaches Bearer authorization when a token is provided and handles 401 callbacks.
 */
async function apiRequest(endpoint, { method = 'GET', body, token, onUnauthorized } = {}) {
  if (!API_BASE_URL) {
    throw new ApiError('VITE_API_URL is not configured.', 0);
  }

  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.status === 401) {
    onUnauthorized?.();
    throw new ApiError(payload?.message || 'Unauthorized. Please log in again.', 401);
  }

  if (!response.ok) {
    throw new ApiError(payload?.message || `Request failed with status ${response.status}.`, response.status);
  }

  return payload;
}

export const loginUser = (credentials) =>
  apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
  });

export const fetchHubs = () => apiRequest('/hubs');

export const toggleHubOperational = (hubId, token, onUnauthorized) =>
  apiRequest(`/hubs/${hubId}`, {
    method: 'PATCH',
    token,
    onUnauthorized,
  });

export const createParcel = (parcelPayload, token, onUnauthorized) =>
  apiRequest('/parcels', {
    method: 'POST',
    body: parcelPayload,
    token,
    onUnauthorized,
  });

export const fetchMyParcels = (token, onUnauthorized) =>
  apiRequest('/parcels/my', {
    method: 'GET',
    token,
    onUnauthorized,
  });

export const cancelParcel = (parcelId, token, onUnauthorized) =>
  apiRequest(`/parcels/${parcelId}/cancel`, {
    method: 'PATCH',
    token,
    onUnauthorized,
  });

export const updateParcelStatus = (parcelId, status, token, onUnauthorized) =>
  apiRequest(`/parcels/${parcelId}/status`, {
    method: 'PATCH',
    body: { status },
    token,
    onUnauthorized,
  });
