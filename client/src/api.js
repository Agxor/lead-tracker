// Small wrapper around fetch for the leads API.
// In development the Vite proxy handles /api; in production VITE_API_URL points to the deployed server.
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

async function request(url, options = {}) {
  const res = await fetch(`${BASE}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

export const getLeads = (status) =>
  request(`/api/leads${status ? `?status=${encodeURIComponent(status)}` : ""}`);
export const createLead = (lead) => request("/api/leads", { method: "POST", body: JSON.stringify(lead) });
export const updateLead = (id, lead) => request(`/api/leads/${id}`, { method: "PUT", body: JSON.stringify(lead) });
export const deleteLead = (id) => request(`/api/leads/${id}`, { method: "DELETE" });