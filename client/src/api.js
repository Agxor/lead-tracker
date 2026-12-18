// Small wrapper around fetch for the leads API.
// In development the Vite proxy handles /api; in production VITE_API_URL points to the deployed server.
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// Each browser gets a random id, saved in localStorage. The server uses it to keep every device's leads separate.
function getDeviceId() {
  try {
    let id = localStorage.getItem("leadTrackerDeviceId");
    if (!id) {
      id = (crypto.randomUUID && crypto.randomUUID()) ||
        "d" + Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem("leadTrackerDeviceId", id);
    }
    return id;
  } catch {
    return fallbackId; // storage blocked: works for this session only
  }
}
const fallbackId = "s" + Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2);

async function request(url, options = {}) {
  const res = await fetch(`${BASE}${url}`, {
    headers: { "Content-Type": "application/json", "X-Device-Id": getDeviceId() },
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