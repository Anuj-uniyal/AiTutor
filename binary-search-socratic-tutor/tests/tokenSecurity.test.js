/**
 * Requirements: R4, R9, S1, S6
 * Token security tests: tampering, expiry, wrong secret, completed-token replay, and ignored client counters.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { createAppServer } from '../src/server.js';
import { resetRateLimiter } from '../src/api/pipeline.js';
import { createRun } from '../src/engine/runState.js';
import { signState, verifyState, TokenError, TOKEN_TTL_MS } from '../src/security/stateToken.js';

const SECRET_A = 'token-security-secret-alpha-32-chars';
const SECRET_B = 'token-security-secret-bravo-32-chars';

async function invokeServer(server, method, url, bodyObj) {
  const req = new PassThrough();
  req.method = method;
  req.url = url;
  req.headers = { 'content-type': 'application/json' };
  req.socket = { remoteAddress: '127.0.0.1' };
  const chunks = [];
  let doneResolve;
  const done = new Promise((r) => {
    doneResolve = r;
  });
  const res = {
    statusCode: 200,
    setHeader() {},
    end(c) {
      if (c) chunks.push(Buffer.from(String(c)));
      doneResolve();
    }
  };
  server.emit('request', req, res);
  req.end(JSON.stringify(bodyObj));
  await done;
  return { status: res.statusCode, data: JSON.parse(Buffer.concat(chunks).toString('utf8')) };
}

describe('security/tokenSecurity', () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it('rejects tampered token payload, tampered signature, wrong secret, and expired tokens over HTTP', async () => {
    const server = createAppServer({
      provider: { generateStructuredTurn: async () => ({}) },
      secret: SECRET_A
    });
    const start = await invokeServer(server, 'POST', '/api/start', {});
    const [payloadB64, sigB64] = start.data.stateToken.split('.');

    // Tampered payload
    const fakePayload = Buffer.from(
      JSON.stringify({
        v: 1,
        iat: Date.now(),
        exp: Date.now() + 60_000,
        state: { ...createRun(), turnsUsed: 0, maxTurns: 99 }
      })
    ).toString('base64url');
    const tamperedPayloadRes = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: `${fakePayload}.${sigB64}`,
      message: 'hi'
    });
    assert.equal(tamperedPayloadRes.status, 400);
    assert.equal(tamperedPayloadRes.data.code, 'TOKEN_INVALID');

    // Tampered signature
    const badSig = sigB64.slice(0, -2) + (sigB64.endsWith('aa') ? 'bb' : 'aa');
    const tamperedSigRes = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: `${payloadB64}.${badSig}`,
      message: 'hi'
    });
    assert.equal(tamperedSigRes.status, 400);

    // Wrong secret
    const otherToken = signState(createRun(), SECRET_B);
    const wrongSecretRes = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: otherToken,
      message: 'hi'
    });
    assert.equal(wrongSecretRes.status, 400);

    // Expired token
    const expiredToken = signState(createRun(), SECRET_A, Date.now() - TOKEN_TTL_MS - 5000);
    const expiredRes = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: expiredToken,
      message: 'hi'
    });
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.data.code, 'TOKEN_EXPIRED');
    assert.throws(() => verifyState(expiredToken, SECRET_A), TokenError);
  });

  it('rejects replayed completed-state token and ignores client-supplied counter overrides', async () => {
    const server = createAppServer({
      provider: {
        generateStructuredTurn: async () => ({
          inputType: 'attempt',
          correctness: 'incorrect',
          checkpointsDemonstrated: [],
          checkpointsMissing: ['C2'],
          misconception: 'linear_scan',
          action: 'hint',
          tutorMessage: 'Hint 1: find the first middle index.',
          evidenceNote: 'Linear scan.',
          nextStep: null,
          solutionExplanation: null
        })
      },
      secret: SECRET_A
    });

    const start = await invokeServer(server, 'POST', '/api/start', {});
    const t1 = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: start.data.stateToken,
      message: 'linear scan',
      turnsUsed: 0,
      hintsUsed: 0,
      maxTurns: 99
    });
    assert.equal(t1.status, 200);
    assert.equal(t1.data.publicState.turn, 1);
    assert.equal(t1.data.publicState.maxTurns, 4);

    // Complete via Show Solution
    const sol = await invokeServer(server, 'POST', '/api/solution', {
      stateToken: t1.data.stateToken,
      message: ''
    });
    assert.equal(sol.status, 200);
    assert.equal(sol.data.status, 'completed');

    // Replay completed token -> rejected with 409 RUN_COMPLETED
    const replay = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: sol.data.stateToken,
      message: 'try again on completed token'
    });
    assert.equal(replay.status, 409);
    assert.equal(replay.data.code, 'RUN_COMPLETED');
  });
});
