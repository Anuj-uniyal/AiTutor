/**
 * Requirements: R1, R4, R8, S1, S6
 * Provider failure tests: timeout, 429, 500, malformed JSON, empty body, and zero key exposure.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { createGeminiProvider } from '../src/ai/provider.js';
import { createAppServer } from '../src/server.js';
import { resetRateLimiter } from '../src/api/pipeline.js';

const TEST_SECRET = 'provider-failure-test-secret-32-chars';
const FAKE_KEY = 'AIza' + 'SyFakeSecretKeyValueForTesting99999';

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
  const raw = Buffer.concat(chunks).toString('utf8');
  return { status: res.statusCode, raw, data: JSON.parse(raw) };
}

describe('ai/providerFailure', () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  const failureScenarios = [
    {
      name: 'timeout (AbortError)',
      fetchImpl: (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            const err = new Error(`Aborted with key ${FAKE_KEY}`);
            err.name = 'AbortError';
            reject(err);
          });
        })
    },
    {
      name: 'HTTP 429 after retry',
      fetchImpl: async () => ({ status: 429, ok: false })
    },
    {
      name: 'HTTP 500 after retry',
      fetchImpl: async () => ({ status: 500, ok: false })
    },
    {
      name: 'malformed JSON text from Gemini',
      fetchImpl: async () => ({
        status: 200,
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{not valid json' }] } }]
        })
      })
    },
    {
      name: 'empty response body from Gemini',
      fetchImpl: async () => ({
        status: 200,
        ok: true,
        json: async () => ({ candidates: [] })
      })
    }
  ];

  for (const scenario of failureScenarios) {
    it(`triggers labelled fallback and obeys limits on ${scenario.name} without leaking API key`, async () => {
      const provider = createGeminiProvider({
        apiKey: FAKE_KEY,
        model: 'gemini-2.5-flash',
        fetchImpl: scenario.fetchImpl,
        timeoutMs: 25,
        retryDelayMs: 5
      });

      const server = createAppServer({ provider, secret: TEST_SECRET });
      const start = await invokeServer(server, 'POST', '/api/start', {});
      assert.equal(start.raw.includes(FAKE_KEY), false);

      const t1 = await invokeServer(server, 'POST', '/api/turn', {
        stateToken: start.data.stateToken,
        message: 'It checks 3, 8, 12, 17, 23, 31 one by one.'
      });
      assert.equal(t1.status, 200);
      assert.equal(t1.data.fallback, true);
      assert.equal(t1.data.kind, 'clarify');
      assert.equal(t1.data.publicState.turn, 1);
      assert.equal(t1.data.publicState.hintsUsed, 0);
      assert.equal(t1.raw.includes(FAKE_KEY), false);

      const t2 = await invokeServer(server, 'POST', '/api/turn', {
        stateToken: t1.data.stateToken,
        message: 'First mid is 4, value 23, then I stop.'
      });
      assert.equal(t2.data.fallback, true);
      assert.equal(t2.data.kind, 'hint');
      assert.equal(t2.data.publicState.turn, 2);
      assert.equal(t2.data.publicState.hintsUsed, 1);
      assert.equal(t2.raw.includes(FAKE_KEY), false);

      const t3 = await invokeServer(server, 'POST', '/api/turn', {
        stateToken: t2.data.stateToken,
        message: 'Still stuck on boundaries.'
      });
      assert.equal(t3.data.fallback, true);
      assert.equal(t3.data.kind, 'hint');
      assert.equal(t3.data.publicState.turn, 3);
      assert.equal(t3.data.publicState.hintsUsed, 2);
      assert.equal(t3.raw.includes(FAKE_KEY), false);

      const t4 = await invokeServer(server, 'POST', '/api/turn', {
        stateToken: t3.data.stateToken,
        message: 'Still stuck.'
      });
      assert.equal(t4.data.fallback, true);
      assert.equal(t4.data.kind, 'reveal');
      assert.equal(t4.data.status, 'completed');
      assert.equal(t4.data.publicState.turn, 4);
      assert.equal(t4.data.summary.label, 'Getting Started');
      assert.equal(t4.raw.includes(FAKE_KEY), false);
    });
  }
});
