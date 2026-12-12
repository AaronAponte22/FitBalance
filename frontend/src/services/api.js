const API_URL = import.meta.env.VITE_API_URL || 'https://fitbalance-2zq8.onrender.com/api';

let authToken = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const activeToken = token ?? authToken;

  const headers = {
    'Content-Type': 'application/json',
  };

  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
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