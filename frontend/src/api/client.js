/**
 * Fetch wrapper for the backend (proxied under /api by Vite).
 * Adds the Bearer token, JSON-encodes bodies, parses JSON or plain-text
 * responses, and throws Error(<server message>) on a non-ok status.
 */
export async function apiFetch(path, { token, method = "GET", body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`/api${path}`, {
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
    return text; // e.g. the JWT returned by login/register
  }
}
