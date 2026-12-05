/**
 * Requirements: R1, R2, R3, R4, R5, R6, R7, R8, R9, S1, S2, S3, S4
 * Serverless handler for POST /api/turn — runs the guarded Socratic tutoring turn pipeline.
 */
import {
  checkRateLimit,
  executeTurn,
  getClientIp,
  mapSafeError,
  readJsonBody,
  sendJson
} from '../src/api/pipeline.js';

/**
 * Handles POST /api/turn requests.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {{ provider?: object, secret?: string, nowMs?: number, forceShowSolution?: boolean }} [deps]
 */
export default async function handler(req, res, deps = {}) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed; use POST', code: 'METHOD_NOT_ALLOWED' });
    return;
  }
  if (!checkRateLimit(getClientIp(req), deps.nowMs)) {
    sendJson(res, 429, { error: 'Too many requests; please wait and retry.', code: 'RATE_LIMITED' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const result = await executeTurn(body, deps);
    sendJson(res, 200, result);
  } catch (err) {
    const safe = mapSafeError(err);
    sendJson(res, safe.status, safe.body);
  }
}
