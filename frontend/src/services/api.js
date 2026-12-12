const RAW_API_URL =
  import.meta?.env?.VITE_API_URL || 'https://fitbalance-backend-v2.onrender.com/api';

const API_URL = RAW_API_URL.trim().replace(/\/+$/, '');

let authToken = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const activeToken = token ?? authToken;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
  };

  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const response = await fetch(`${API_URL}${cleanEndpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Error ${response.status} en la petición`);
  }

  return data;
}