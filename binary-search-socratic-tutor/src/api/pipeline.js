/**
 * Requirements: R1, R4, R5, R6, R7, R8, R9, R10, S1, S2
 * Shared HTTP utilities, rate limiter, security headers, and core tutoring turn pipeline.
 * Core Principle: AI judges and teaches; the application decides what is allowed.
 */
import { getPublicProblem } from '../content/practiceProblem.js';
import { createRun, toPublicState, RunCompletedError } from '../engine/runState.js';
import { decideAllowedActions, applyTurn } from '../engine/flow.js';
import { buildSummary } from '../engine/labels.js';
import { classifyInput } from '../safety/inputGate.js';
import { signState, verifyState, resolveSessionSecret, TokenError } from '../security/stateToken.js';
import { createGeminiProvider } from '../ai/provider.js';
import { evaluateTurnWithGuards } from '../ai/guards.js';

export const MAX_BODY_BYTES = 4096;
const MAX_RATE_BUCKETS = 2000;

export const SECURITY_HEADERS = Object.freeze({
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin'
});

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 40;
const rateBuckets = new Map();

/**
 * Clears the in-memory rate-limit buckets (used by automated tests).
 */
export function resetRateLimiter() {
  rateBuckets.clear();
}

/**
 * Best-effort in-memory per-IP fixed-window rate limiter.
 * @param {string} ip
 * @param {number} [nowMs]
 * @returns {boolean} true if allowed, false if rate-limited
 */
export function checkRateLimit(ip, nowMs = Date.now()) {
  const key = String(ip || 'unknown').slice(0, 64);
  const entry = rateBuckets.get(key);
  if (!entry || nowMs - entry.windowStart >= RATE_WINDOW_MS) {
    if (!entry && rateBuckets.size >= MAX_RATE_BUCKETS) {
      for (const [bucketKey, val] of rateBuckets.entries()) {
        if (nowMs - val.windowStart >= RATE_WINDOW_MS || rateBuckets.size >= MAX_RATE_BUCKETS) {
          rateBuckets.delete(bucketKey);
        }
        if (rateBuckets.size < MAX_RATE_BUCKETS) break;
      }
    }
    rateBuckets.set(key, { windowStart: nowMs, count: 1 });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

/**
 * Extracts and sanitizes client IP address from Node/Vercel request headers.
 * @param {import('node:http').IncomingMessage & { ip?: string }} req
 * @returns {string}
 */
export function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  const raw =
    typeof forwarded === 'string' && forwarded.trim()
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress || req.ip || 'local';
  const cleaned = String(raw).replace(/[^0-9a-fA-F.:]/g, '').slice(0, 64);
  return cleaned || 'local';
}

/**
 * Applies security headers and sends a safe JSON response without leaking internals.
 * @param {import('node:http').ServerResponse} res
 * @param {number} statusCode
 * @param {object} payload
 */
export function sendJson(res, statusCode, payload) {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(k, v);
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

/**
 * Reads and parses a JSON request body up to MAX_BODY_BYTES (4KB).
 * Supports pre-parsed req.body when invoked inside Vercel runtimes.
 * @param {import('node:http').IncomingMessage & { body?: unknown }} req
 * @returns {Promise<object>}
 */
export async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      const serialized = JSON.stringify(req.body);
      if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
        const err = new Error('Request body exceeds 4KB limit');
        err.code = 'PAYLOAD_TOO_LARGE';
        err.status = 413;
        throw err;
      }
      return req.body;
    }
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        const err = new Error('Request body exceeds 4KB limit');
        err.code = 'PAYLOAD_TOO_LARGE';
        err.status = 413;
        throw err;
      }
      try {
        return JSON.parse(req.body || '{}');
      } catch {
        const err = new Error('Malformed JSON body');
        err.code = 'INVALID_JSON';
        err.status = 400;
        throw err;
      }
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) {
        return;
      }
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        settled = true;
        const err = new Error('Request body exceeds 4KB limit');
        err.code = 'PAYLOAD_TOO_LARGE';
        err.status = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) {
        return;
      }
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          const err = new Error('JSON body must be an object');
          err.code = 'INVALID_JSON';
          err.status = 400;
          reject(err);
          return;
        }
        resolve(parsed);
      } catch {
        const err = new Error('Malformed JSON body');
        err.code = 'INVALID_JSON';
        err.status = 400;
        reject(err);
      }
    });

    req.on('error', () => {
      if (!settled) {
        settled = true;
        const err = new Error('Request stream error');
        err.code = 'REQUEST_ERROR';
        err.status = 400;
        reject(err);
      }
    });
  });
}

/**
 * Creates a fresh tutoring run payload.
 * @param {{ secret?: string, nowMs?: number }} [deps]
 * @returns {object}
 */
export function executeStart(deps = {}) {
  const secret = deps.secret ?? resolveSessionSecret();
  const nowMs = deps.nowMs ?? Date.now();
  const state = createRun();
  const stateToken = signState(state, secret, nowMs);

  return {
    stateToken,
    publicState: toPublicState(state),
    problem: getPublicProblem(),
    welcomeMessage:
      'Explain how Binary Search finds 31 in the sorted array above, tracing middle indices and boundary updates (up to 4 turns: clarifying question, Hint 1, Hint 2, then answer).'
  };
}

/**
 * Executes the complete server-side tutoring pipeline for a turn or solution request.
 *
 * @param {{ stateToken?: string, message?: unknown, showSolution?: boolean }} body
 * @param {{
 *   provider?: { generateStructuredTurn: (p: object) => Promise<object> },
 *   secret?: string,
 *   nowMs?: number,
 *   forceShowSolution?: boolean
 * }} [deps]
 * @returns {Promise<object>}
 */
export async function executeTurn(body, deps = {}) {
  const secret = deps.secret ?? resolveSessionSecret();
  const nowMs = deps.nowMs ?? Date.now();
  const provider = deps.provider ?? createGeminiProvider();

  const currentState = verifyState(body?.stateToken, secret, nowMs);
  const showSolution = deps.forceShowSolution === true || body?.showSolution === true;
  const { inputKind, cleanMessage } = classifyInput(body?.message, { showSolution });

  const allowedActions = decideAllowedActions(currentState, inputKind);
  const { verdict, fallback } = await evaluateTurnWithGuards({
    provider,
    state: currentState,
    inputKind,
    cleanMessage,
    allowedActions
  });

  const { state: nextState, appliedAction } = applyTurn(
    currentState,
    inputKind,
    verdict,
    cleanMessage
  );

  const nextToken = signState(nextState, secret, nowMs);
  const response = {
    tutorMessage: verdict.tutorMessage,
    kind: appliedAction,
    publicState: toPublicState(nextState),
    status: nextState.status,
    fallback,
    stateToken: nextToken
  };

  if (nextState.status === 'completed') {
    response.summary = buildSummary(nextState, verdict);
  }

  return response;
}

/**
 * Maps internal errors into safe, non-leaking HTTP status codes and JSON error bodies.
 * @param {unknown} err
 * @returns {{ status: number, body: { error: string, code: string } }}
 */
export function mapSafeError(err) {
  if (err instanceof TokenError) {
    const status =
      err.code === 'CONFIG_ERROR'
        ? 500
        : err.code === 'RUN_COMPLETED'
          ? 409
          : err.code === 'TOKEN_EXPIRED'
            ? 401
            : 400;
    return { status, body: { error: err.message, code: err.code } };
  }
  if (err instanceof RunCompletedError) {
    return { status: 409, body: { error: err.message, code: err.code } };
  }
  if (err && typeof err === 'object' && 'status' in err && 'code' in err) {
    return {
      status: Number(err.status) || 400,
      body: { error: String(err.message || 'Bad request'), code: String(err.code) }
    };
  }
  return {
    status: 500,
    body: { error: 'An unexpected server error occurred.', code: 'INTERNAL_ERROR' }
  };
}
