/**
 * Requirements: R4, R9, S1, S6
 * Tests for HMAC-SHA256 signed state tokens, expiry, tampering, and replay guards.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../src/engine/runState.js';
import { applyTurn } from '../src/engine/flow.js';
import { signState, verifyState, TokenError, TOKEN_TTL_MS } from '../src/security/stateToken.js';

const TEST_SECRET = 'test-session-secret-with-32-plus-characters';

describe('security/stateToken', () => {
  it('signs and verifies an active run state round-trip', () => {
    const run = createRun();
    const now = 1_700_000_000_000;
    const token = signState(run, TEST_SECRET, now);
    const decoded = verifyState(token, TEST_SECRET, now + 1000);
    assert.equal(decoded.runId, run.runId);
    assert.equal(decoded.turnsUsed, 0);
    assert.equal(Object.isFrozen(decoded), true);
  });

  it('rejects tampered payload or tampered signature', () => {
    const run = createRun();
    const token = signState(run, TEST_SECRET, 1000);
    const [payloadB64, sigB64] = token.split('.');

    const tamperedPayload = Buffer.from(
      JSON.stringify({ v: 1, iat: 1000, exp: 999999999, state: { ...run, turnsUsed: 0, hintsUsed: 0 } })
    ).toString('base64url');
    assert.throws(() => verifyState(`${tamperedPayload}.${sigB64}`, TEST_SECRET, 2000), TokenError);

    const flippedSig = sigB64.slice(0, -1) + (sigB64.endsWith('a') ? 'b' : 'a');
    assert.throws(() => verifyState(`${payloadB64}.${flippedSig}`, TEST_SECRET, 2000), TokenError);
  });

  it('rejects expired tokens and wrong secret', () => {
    const run = createRun();
    const now = 1_700_000_000_000;
    const token = signState(run, TEST_SECRET, now);

    assert.throws(
      () => verifyState(token, TEST_SECRET, now + TOKEN_TTL_MS + 1),
      (err) => err instanceof TokenError && err.code === 'TOKEN_EXPIRED'
    );
    assert.throws(
      () => verifyState(token, 'wrong-secret-000000000000000000', now + 100),
      (err) => err instanceof TokenError && err.code === 'TOKEN_INVALID'
    );
  });

  it('rejects replayed completed-state tokens by default', () => {
    const run = createRun();
    const done = applyTurn(run, 'solution_request', { action: 'reveal', tutorMessage: 'Done' }).state;
    const token = signState(done, TEST_SECRET, 1000);
    assert.throws(
      () => verifyState(token, TEST_SECRET, 2000),
      (err) => err instanceof TokenError && err.code === 'RUN_COMPLETED'
    );
  });
});
