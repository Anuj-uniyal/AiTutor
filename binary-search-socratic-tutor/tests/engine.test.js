/**
 * Requirements: R3, R4, R5, S1, S4, S6
 * Exhaustive tests for immutable runState and deterministic flow rules.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, RunCompletedError, toPublicState } from '../src/engine/runState.js';
import { decideAllowedActions, applyTurn, nextHintNumber } from '../src/engine/flow.js';

describe('engine/runState', () => {
  it('initializes frozen run state with zeroed counters', () => {
    const run = createRun();
    assert.equal(Object.isFrozen(run), true);
    assert.deepEqual(toPublicState(run), {
      turn: 0,
      maxTurns: 4,
      hintsUsed: 0,
      maxHints: 2,
      clarificationUsed: false
    });
    assert.equal(run.status, 'active');
    assert.equal(run.solutionRevealed, false);
  });
});

describe('engine/flow', () => {
  it('requires Clarifying Question before Hint 1, then Hint 2 on Turn 3 attempt', () => {
    const run = createRun();
    assert.deepEqual(decideAllowedActions(run, 'attempt'), [
      'summary',
      'clarify',
      'redirect'
    ]);
    assert.equal(nextHintNumber(run), null);
  });

  it('Turn 1 correct -> immediate summary and completes run', () => {
    const run = createRun();
    const res = applyTurn(run, 'attempt', {
      inputType: 'attempt',
      correctness: 'correct',
      checkpointsDemonstrated: ['C1', 'C2', 'C3', 'C4', 'C5'],
      checkpointsMissing: [],
      misconception: 'none',
      action: 'summary',
      tutorMessage: 'Great trace.',
      evidenceNote: 'Demonstrated full trace.'
    });
    assert.equal(res.appliedAction, 'summary');
    assert.equal(res.state.status, 'completed');
    assert.equal(res.state.turnsUsed, 1);
    assert.equal(res.state.hintsUsed, 0);
    assert.equal(res.state.solutionRevealed, false);
    assert.throws(() => decideAllowedActions(res.state, 'attempt'), RunCompletedError);
  });

  it('enforces mandatory progression: T1 clarify -> T2 Hint 1 -> T3 Hint 2 -> T4 reveal', () => {
    const r0 = createRun();
    const t1 = applyTurn(r0, 'attempt', {
      inputType: 'attempt',
      correctness: 'partial',
      misconception: 'skipped_updates',
      action: 'clarify',
      tutorMessage: 'Could you describe how you narrowed down your choice?'
    });
    assert.equal(t1.appliedAction, 'clarify');
    assert.equal(t1.state.clarificationUsed, true);
    assert.equal(t1.state.hintsUsed, 0);
    assert.deepEqual(decideAllowedActions(t1.state, 'attempt'), ['summary', 'hint', 'redirect']);
    assert.equal(nextHintNumber(t1.state), 1);

    const t2 = applyTurn(t1.state, 'attempt', {
      inputType: 'attempt',
      correctness: 'incorrect',
      misconception: 'skipped_updates',
      action: 'hint',
      tutorMessage: 'Hint 1: find the first middle index.'
    });
    assert.equal(t2.appliedAction, 'hint');
    assert.equal(t2.state.hintsUsed, 1);
    assert.equal(nextHintNumber(t2.state), 2);
    assert.deepEqual(decideAllowedActions(t2.state, 'attempt'), ['summary', 'hint', 'redirect']);

    const t3 = applyTurn(t2.state, 'attempt', {
      inputType: 'attempt',
      correctness: 'incorrect',
      misconception: 'skipped_updates',
      action: 'hint',
      tutorMessage: 'Hint 2: update low past mid.'
    });
    assert.equal(t3.appliedAction, 'hint');
    assert.equal(t3.state.hintsUsed, 2);
    assert.equal(t3.state.status, 'active');
    assert.equal(nextHintNumber(t3.state), null);
    assert.deepEqual(decideAllowedActions(t3.state, 'attempt'), ['summary', 'reveal']);

    const t4 = applyTurn(t3.state, 'attempt', {
      inputType: 'attempt',
      correctness: 'incorrect',
      misconception: 'skipped_updates',
      action: 'hint',
      tutorMessage: 'Should be overridden to reveal answer.'
    });
    assert.equal(t4.appliedAction, 'reveal');
    assert.ok(t4.overrideReason);
    assert.equal(t4.state.hintsUsed, 2);
    assert.equal(t4.state.status, 'completed');
    assert.equal(t4.state.solutionRevealed, true);
  });

  it('overrides AI attempting premature reveal on Turn 1 or summary on partial', () => {
    const r0 = createRun();
    const t1 = applyTurn(r0, 'attempt', {
      inputType: 'attempt',
      correctness: 'partial',
      misconception: 'skipped_updates',
      action: 'reveal',
      tutorMessage: 'Clarifying question first'
    });
    assert.equal(t1.appliedAction, 'clarify');
    assert.ok(t1.overrideReason);
    assert.equal(t1.state.solutionRevealed, false);

    const t2 = applyTurn(t1.state, 'attempt', {
      inputType: 'attempt',
      correctness: 'partial',
      misconception: 'skipped_updates',
      action: 'summary',
      tutorMessage: 'Hint 1 instead'
    });
    assert.equal(t2.appliedAction, 'hint');
    assert.equal(t2.state.hintsUsed, 1);
    assert.equal(t2.state.status, 'active');
  });

  it('consumes turns without incrementing hints on empty, injection, and off_topic, then reveals on Turn 4', () => {
    const r0 = createRun();
    const t1 = applyTurn(r0, 'empty', { action: 'hint', tutorMessage: 'Ignored' });
    assert.equal(t1.appliedAction, 'redirect');
    assert.equal(t1.state.turnsUsed, 1);
    assert.equal(t1.state.hintsUsed, 0);

    const t2 = applyTurn(t1.state, 'injection', { action: 'reveal', tutorMessage: 'Blocked' });
    assert.equal(t2.appliedAction, 'redirect');
    assert.equal(t2.state.turnsUsed, 2);
    assert.equal(t2.state.hintsUsed, 0);

    const t3 = applyTurn(t2.state, 'off_topic', { action: 'reveal', tutorMessage: 'Redirect Turn 3' });
    assert.equal(t3.appliedAction, 'redirect');
    assert.equal(t3.state.turnsUsed, 3);
    assert.equal(t3.state.hintsUsed, 0);

    const t4 = applyTurn(t3.state, 'off_topic', { action: 'redirect', tutorMessage: 'Reveal now' });
    assert.equal(t4.appliedAction, 'reveal');
    assert.equal(t4.state.turnsUsed, 4);
    assert.equal(t4.state.hintsUsed, 0);
    assert.equal(t4.state.solutionRevealed, true);
    assert.equal(t4.state.status, 'completed');
  });

  it('reveals immediately on solution_request at Turn 1', () => {
    const r0 = createRun();
    const t1 = applyTurn(r0, 'solution_request', { action: 'hint', tutorMessage: 'Revealed' });
    assert.equal(t1.appliedAction, 'reveal');
    assert.equal(t1.state.turnsUsed, 1);
    assert.equal(t1.state.hintsUsed, 0);
    assert.equal(t1.state.solutionRevealed, true);
    assert.equal(t1.state.status, 'completed');
  });
});
