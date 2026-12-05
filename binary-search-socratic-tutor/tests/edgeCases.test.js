/**
 * Requirements: R2, R8, S1, S6
 * Edge-case tests: unicode/emoji, whitespace-only, very long input, rapid double-submit,
 * and differently phrased correct answers.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { classifyInput, MAX_INPUT_CHARS } from '../src/safety/inputGate.js';
import { matchesCompleteTrace } from '../src/ai/fallback.js';
import { createAppServer } from '../src/server.js';
import { resetRateLimiter } from '../src/api/pipeline.js';

const TEST_SECRET = 'edge-cases-secret-key-32-chars-minimum';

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
  return { status: res.statusCode, data: raw ? JSON.parse(raw) : null };
}

describe('edgeCases', () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it('handles unicode and emoji inputs cleanly without crashing', async () => {
    const emojiMsg = '🔍 First mid = 4 (value 23) ➡️ low = 5, mid = 6 (38) ⬅️ high = 5, mid = 5 🎯 found at 5!';
    const gated = classifyInput(emojiMsg);
    assert.equal(gated.inputKind, 'attempt');
    assert.equal(matchesCompleteTrace(gated.cleanMessage), true);
  });

  it('treats whitespace-only input as empty, consuming 1 turn and 0 hints', async () => {
    const server = createAppServer({
      provider: { generateStructuredTurn: async () => ({}) },
      secret: TEST_SECRET
    });
    const start = await invokeServer(server, 'POST', '/api/start', {});
    const res = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: start.data.stateToken,
      message: '   \n\t   '
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.kind, 'redirect');
    assert.equal(res.data.publicState.turn, 1);
    assert.equal(res.data.publicState.hintsUsed, 0);
  });

  it('caps 2500-char valid explanation at 1500 chars and rejects >4KB HTTP body', async () => {
    const longValid = 'Start low=0 high=8. ' + 'x'.repeat(2500);
    const gated = classifyInput(longValid);
    assert.equal(gated.truncated, true);
    assert.equal(gated.cleanMessage.length, MAX_INPUT_CHARS);

    const server = createAppServer({
      provider: { generateStructuredTurn: async () => ({}) },
      secret: TEST_SECRET
    });
    const start = await invokeServer(server, 'POST', '/api/start', {});
    const tooBig = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: start.data.stateToken,
      message: 'z'.repeat(4500)
    });
    assert.equal(tooBig.status, 413);
  });

  it('accepts differently phrased correct answer: "mid indexes 4, 6 then 5; low becomes 5 then high becomes 5; found at 5"', async () => {
    const phrased = 'mid indexes 4, 6 then 5; low becomes 5 then high becomes 5; found at 5';
    assert.equal(matchesCompleteTrace(phrased), true);

    const server = createAppServer({
      provider: {
        generateStructuredTurn: async () => ({
          inputType: 'attempt',
          correctness: 'correct',
          checkpointsDemonstrated: ['C2', 'C3', 'C4', 'C5'],
          checkpointsMissing: ['C1'],
          misconception: 'none',
          action: 'summary',
          tutorMessage: 'Spot on! You traced every mid and boundary update cleanly.',
          evidenceNote: 'Learner gave mids 4, 6, 5 with low=5 and high=5.',
          nextStep: 'Explain why sorted input is required for Binary Search.',
          solutionExplanation: null
        })
      },
      secret: TEST_SECRET
    });

    const start = await invokeServer(server, 'POST', '/api/start', {});
    const res = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: start.data.stateToken,
      message: phrased
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.kind, 'summary');
    assert.equal(res.data.summary.label, 'Demonstrated Understanding');
  });

  it('prevents rapid sequential double-submit after completion via RUN_COMPLETED rejection', async () => {
    const server = createAppServer({
      provider: {
        generateStructuredTurn: async () => ({
          inputType: 'attempt',
          correctness: 'correct',
          checkpointsDemonstrated: ['C1', 'C2', 'C3', 'C4', 'C5'],
          checkpointsMissing: [],
          misconception: 'none',
          action: 'summary',
          tutorMessage: 'Complete!',
          evidenceNote: 'Full trace.',
          nextStep: 'Trace an absent target.',
          solutionExplanation: null
        })
      },
      secret: TEST_SECRET
    });

    const start = await invokeServer(server, 'POST', '/api/start', {});
    const first = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: start.data.stateToken,
      message: 'mid indexes 4, 6 then 5; low becomes 5 then high becomes 5; found at 5'
    });
    assert.equal(first.status, 200);
    assert.equal(first.data.status, 'completed');

    const second = await invokeServer(server, 'POST', '/api/turn', {
      stateToken: first.data.stateToken,
      message: 'double submit'
    });
    assert.equal(second.status, 409);
    assert.equal(second.data.code, 'RUN_COMPLETED');
  });
});
