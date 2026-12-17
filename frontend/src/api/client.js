// In dev, "/api" is proxied by Vite to the backend. In production (Netlify)
// there is no proxy, so VITE_API_URL must point at the deployed backend.
const API_BASE = (import.meta.env.VITE_API_URL ?? "/api").replace(/\/$/, "");

// Adds the Bearer token, JSON-encodes bodies, parses JSON or plain-text
// responses, and throws Error on a non-ok status.
export async function apiFetch(path, { token, method = "GET", body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  if (!res.ok) throw new Error(text || "Something went wrong.");
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
