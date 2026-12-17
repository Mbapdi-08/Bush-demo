const API_BASE = import.meta.env.VITE_API_URL || "";

export const hasApi = Boolean(import.meta.env.VITE_API_URL);

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    throw new Error(body?.error || `Forespørselen feilet (${res.status})`);
  }
  return body;
}

export const api = {
  signup: (payload) =>
    request("/api/auth/signup", { method: "POST", body: JSON.stringify(payload) }),
  login: (email, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  me: () => request("/api/auth/me"),

  getNews: () => request("/api/news"),
  createNews: (title, body) =>
    request("/api/news", { method: "POST", body: JSON.stringify({ title, body }) }),
  deleteNews: (id) => request(`/api/news/${id}`, { method: "DELETE" }),

  getActivities: (room) =>
    request(`/api/activities${room ? `?room=${encodeURIComponent(room)}` : ""}`),
  createActivity: (payload) =>
    request("/api/activities", { method: "POST", body: JSON.stringify(payload) }),
  deleteActivity: (id) => request(`/api/activities/${id}`, { method: "DELETE" }),

  getAttendanceCounts: () => request("/api/attendance-counts"),
  book: (activityId) => request(`/api/activities/${activityId}/book`, { method: "POST" }),
  getRoster: (activityId) => request(`/api/activities/${activityId}/roster`),
  getMyBookings: () => request("/api/bookings/me"),

  getAdminStats: () => request("/api/admin/stats"),
};
