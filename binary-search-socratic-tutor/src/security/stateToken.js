/**
 * Requirements: R4, R8, R9, S1
 * HMAC-SHA256 signed stateless run tokens with timingSafeEqual and 2-hour expiry.
 * Contains only counters and compact tutoring history; never trusts client counters.
 */
import crypto from 'node:crypto';
import { freezeState } from '../engine/runState.js';

export const TOKEN_TTL_MS = 2 * 60 * 60 * 1000;

let ephemeralDevSecret = null;

/**
 * Custom error for token validation and configuration failures.
 */
export class TokenError extends Error {
  /**
   * @param {string} message
   * @param {'TOKEN_MISSING'|'TOKEN_INVALID'|'TOKEN_EXPIRED'|'RUN_COMPLETED'|'CONFIG_ERROR'} code
   */
  constructor(message, code = 'TOKEN_INVALID') {
    super(message);
    this.name = 'TokenError';
    this.code = code;
  }
}

/**
 * Resolves the HMAC secret from SESSION_SECRET, or an ephemeral dev-only secret locally.
 * Throws in production if SESSION_SECRET is missing or too weak.
 * @returns {string}
 */
export function resolveSessionSecret() {
  const envSecret = process.env.SESSION_SECRET;
  if (typeof envSecret === 'string' && envSecret.trim().length >= 16) {
    return envSecret.trim();
  }
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  if (isProd) {
    throw new TokenError('SESSION_SECRET is not configured for production', 'CONFIG_ERROR');
  }
  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

/**
 * Computes HMAC-SHA256 base64url signature for a base64url payload.
 * @param {string} payloadB64
 * @param {string} secret
 * @returns {string}
 */
function signPayload(payloadB64, secret) {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
}

/**
 * Signs an immutable run state into a compact base64url token with 2-hour expiry.
 * @param {Readonly<object>} state
 * @param {string} [secret]
 * @param {number} [nowMs]
 * @returns {string}
 */
export function signState(state, secret = resolveSessionSecret(), nowMs = Date.now()) {
  if (!secret || typeof secret !== 'string') {
    throw new TokenError('Session secret missing', 'CONFIG_ERROR');
  }
  const envelope = {
    v: 1,
    iat: nowMs,
    exp: nowMs + TOKEN_TTL_MS,
    state
  };
  const payloadB64 = Buffer.from(JSON.stringify(envelope), 'utf8').toString('base64url');
  const sigB64 = signPayload(payloadB64, secret);
  return `${payloadB64}.${sigB64}`;
}

/**
 * Verifies signature, expiry, and structure of a signed run token.
 * Rejects completed-state tokens by default to prevent post-completion replay.
 *
 * @param {string} token
 * @param {string} [secret]
 * @param {number} [nowMs]
 * @param {{ allowCompleted?: boolean }} [options]
 * @returns {Readonly<object>}
 */
export function verifyState(
  token,
  secret = resolveSessionSecret(),
  nowMs = Date.now(),
  options = { allowCompleted: false }
) {
  if (typeof token !== 'string' || token.trim().length === 0) {
    throw new TokenError('Missing stateToken', 'TOKEN_MISSING');
  }
  if (!secret || typeof secret !== 'string') {
    throw new TokenError('Session secret missing', 'CONFIG_ERROR');
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new TokenError('Malformed stateToken', 'TOKEN_INVALID');
  }

  const [payloadB64, sigB64] = parts;
  const expectedSigB64 = signPayload(payloadB64, secret);

  const actualBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSigB64, 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    throw new TokenError('Invalid stateToken signature', 'TOKEN_INVALID');
  }

  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    throw new TokenError('Invalid stateToken payload', 'TOKEN_INVALID');
  }

  if (
    !parsed ||
    parsed.v !== 1 ||
    typeof parsed.exp !== 'number' ||
    typeof parsed.iat !== 'number' ||
    !parsed.state ||
    typeof parsed.state !== 'object'
  ) {
    throw new TokenError('Invalid stateToken structure', 'TOKEN_INVALID');
  }

  if (nowMs > parsed.exp) {
    throw new TokenError('Session token expired; please start a new run', 'TOKEN_EXPIRED');
  }

  const { state } = parsed;
  if (
    typeof state.turnsUsed !== 'number' ||
    typeof state.hintsUsed !== 'number' ||
    typeof state.clarificationUsed !== 'boolean' ||
    (state.status !== 'active' && state.status !== 'completed')
  ) {
    throw new TokenError('Corrupted state fields in token', 'TOKEN_INVALID');
  }

  if (!options?.allowCompleted && state.status === 'completed') {
    throw new TokenError('This run is already completed; start a new run', 'RUN_COMPLETED');
  }

  return freezeState(state);
}
