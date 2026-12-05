/**
 * Shared JSON POST helper for tutor serverless endpoints (/api/start, /api/turn, /api/solution).
 * Validates JSON parsing cleanly and maps non-2xx responses into descriptive errors.
 *
 * @param {string} endpoint
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function postTutorEndpoint(endpoint, payload = {}) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const rawText = await res.text();
  let data = {};
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(`Invalid response from tutor API (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    throw new Error(data?.error || 'Tutor request failed.');
  }

  return data;
}
