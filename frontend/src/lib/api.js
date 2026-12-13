import { authStorage } from './authStorage';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// An error that carries the HTTP status and the backend's own message.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Called when the server rejects our token (expired or invalid), so the
// auth state can log the user out. Registered by AuthProvider.
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

// Turns { name: 'rock', minPrice: '' } into "?name=rock" (skips empty values).
const buildQueryString = (query = {}) => {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, value);
    }
  });
  const text = params.toString();
  return text ? `?${text}` : '';
};

// The single function every API call goes through.
const request = async (path, { method = 'GET', body, query } = {}) => {
  const session = authStorage.read();

  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}${buildQueryString(query)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // A 401 while we HAD a token means it expired: log out. (A failed
    // login also returns 401 but we have no token then, so it is ignored.)
    if (response.status === 401 && session?.token && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError(data.error || 'Something went wrong', response.status);
  }

  return data;
};

// One named function per backend endpoint, so pages never build URLs.
export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),

  listEvents: () => request('/events'),
  searchEvents: (query) => request('/events/search', { query }),
  createEvent: (body) => request('/events', { method: 'POST', body }),
  updateEvent: (id, body) => request(`/events/${id}`, { method: 'PUT', body }),
  deleteEvent: (id) => request(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id, seats) =>
    request(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  bookTickets: (id, tickets) =>
    request(`/events/${id}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request('/bookings/me'),
  cancelBooking: (id) => request(`/bookings/${id}/cancel`, { method: 'POST' }),
};