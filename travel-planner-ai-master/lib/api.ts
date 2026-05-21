const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const getToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_token");
};

const buildHeaders = (extra?: HeadersInit): HeadersInit => {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
};

const handleResponse = async (res: Response) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data;
};

export const api = {
  get: async (path: string) => {
    const res = await fetch(`${API_BASE}${path}`, { headers: buildHeaders() });
    return handleResponse(res);
  },

  post: async (path: string, body?: unknown) => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: buildHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return handleResponse(res);
  },

  put: async (path: string, body?: unknown) => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "PUT",
      headers: buildHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return handleResponse(res);
  },

  delete: async (path: string, body?: unknown) => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "DELETE",
      headers: buildHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return handleResponse(res);
  },
};

// Auth endpoints
export const authApi = {
  register: (email: string, password: string, firstName?: string, lastName?: string) =>
    api.post("/auth/register", { email, password, firstName, lastName }),

  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),

  me: () => api.get("/auth/me"),

  updateMe: (data: { firstName: string; lastName: string }) =>
    api.put("/auth/me", data),
};

// Plan endpoints
export const planApi = {
  getAll: () => api.get("/plans"),
  getOne: (id: string) => api.get(`/plans/${id}`),
  getPublic: (id: string) => api.get(`/plans/${id}/public`),
  getPublicPaginated: (companionId: string | undefined, page: number, limit: number) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (companionId) params.set("companion", companionId);
    return api.get(`/plans/public?${params}`);
  },
  create: (data: {
    placeName: string;
    noOfDays: string;
    activityPreferences?: string[];
    fromDate?: number;
    toDate?: number;
    companion?: string;
    isGeneratedUsingAI: boolean;
  }) => api.post("/plans", data),
  update: (id: string, key: string, data: unknown) =>
    api.put(`/plans/${id}`, { key, data }),
  delete: (id: string) => api.delete(`/plans/${id}`),
  getUsers: (id: string) => api.get(`/plans/${id}/users`),
  addItineraryDay: (id: string, newDay: unknown) =>
    api.post(`/plans/${id}/itinerary-day`, { newDay }),
  deleteItineraryDay: (id: string, dayIndex: number) =>
    api.delete(`/plans/${id}/itinerary-day/${dayIndex}`),
  addDay: (id: string, newDay: unknown) =>
    api.post(`/plans/${id}/itinerary-day`, { newDay }),
  deleteDay: (id: string, title: string) =>
    api.delete(`/plans/${id}/itinerary-day`, { title }),
  addPlace: (id: string, name: string, lat: number, lng: number) =>
    api.post(`/plans/${id}/place`, { name, lat, lng }),
  updatePlace: (id: string, placeId: string, name: string, lat: number, lng: number) =>
    api.put(`/plans/${id}/place`, { placeId, name, lat, lng }),
  getCommunity: () => api.get("/plans/community"),
};

// Expense endpoints
export const expenseApi = {
  getByPlan: (planId: string) => api.get(`/expenses/${planId}`),
  create: (data: { planId: string; amount: number; purpose: string; category: string; date: string; userId: string }) =>
    api.post("/expenses", data),
  update: (id: string, data: { amount: number; purpose: string; category: string; date: string; userId: string }) =>
    api.put(`/expenses/${id}`, data),
  delete: (id: string) => api.delete(`/expenses/${id}`),
  deleteBulk: (ids: string[]) => api.delete("/expenses/bulk", { ids }),
  deleteMultiple: (ids: string[]) => api.delete("/expenses/bulk", { ids }),
};

// Settings endpoints
export const settingsApi = {
  get: (planId: string) => api.get(`/settings/${planId}`),
  update: (planId: string, data: {
    currencyCode?: string;
    activityPreferences?: string[];
    fromDate?: number;
    toDate?: number;
    companion?: string;
    isPublished?: boolean;
  }) => api.put(`/settings/${planId}`, data),
};

// Feedback endpoints
export const feedbackApi = {
  submit: (data: { message: string; label: string; planId?: string }) =>
    api.post("/feedback", data),
};

// Access endpoints
export const accessApi = {
  getRecords: (planId: string) => api.get(`/access/${planId}`),
  getInvites: (planId: string) => api.get(`/access/invites/${planId}`),
  invite: (planId: string, email: string) =>
    api.post("/access/invite", { planId, email }),
  createInvite: (planId: string, email: string) =>
    api.post("/access/invite", { planId, email }),
  revokeInvite: (inviteId: string) =>
    api.delete(`/access/invites/${inviteId}`),
  joinByToken: (token: string) => api.post("/access/join", { token }),
  revokeAccess: (planId: string, userId: string) =>
    api.delete(`/access/${planId}/${userId}`),
  revoke: (planId: string, userId: string) =>
    api.delete(`/access/${planId}/${userId}`),
};

// Payment endpoints
export const paymentApi = {
  createOrder: (amount: number, currency?: string) =>
    api.post("/payments/create-order", { amount, currency }),
};
