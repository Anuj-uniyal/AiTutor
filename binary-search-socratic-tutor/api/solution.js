/**
 * Requirements: R5, R6, R7, S1
 * Serverless handler for POST /api/solution — delegates to the turn pipeline with showSolution=true.
 */
import turnHandler from './turn.js';

/**
 * Handles POST /api/solution requests.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {{ provider?: object, secret?: string, nowMs?: number }} [deps]
 */
export default async function handler(req, res, deps = {}) {
  return turnHandler(req, res, { ...deps, forceShowSolution: true });
}
