/**
 * Requirements: R1, R4, R10, S1
 * Serverless handler for POST /api/start — initializes a signed run token and public problem.
 */
import {
  checkRateLimit,
  executeStart,
  getClientIp,
  mapSafeError,
  sendJson
} from '../src/api/pipeline.js';

/**
 * Handles POST /api/start requests.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {{ secret?: string, nowMs?: number }} [deps]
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
    const result = executeStart(deps);
    sendJson(res, 200, result);
  } catch (err) {
    const safe = mapSafeError(err);
    sendJson(res, safe.status, safe.body);
  }
}
