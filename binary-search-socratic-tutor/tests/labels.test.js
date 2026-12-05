/**
 * Requirements: R5, R6, R7, S6
 * Unit tests for code-derived understanding labels, percentage stripping, and single next step.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../src/engine/runState.js';
import { applyTurn } from '../src/engine/flow.js';
import { deriveLabel, buildSummary, UNDERSTANDING_LABELS } from '../src/engine/labels.js';

describe('engine/labels', () => {
  it('assigns Demonstrated Understanding for 0-hint correct answer even after clarification', () => {
    const r0 = createRun();
    const t1 = applyTurn(r0, 'attempt', {
      inputType: 'attempt',
      correctness: 'partial',
      action: 'clarify',
      tutorMessage: 'Could you clarify your steps?'
    });
    const t2 = applyTurn(t1.state, 'attempt', {
      inputType: 'attempt',
      correctness: 'correct',
      checkpointsDemonstrated: ['C1', 'C2', 'C3', 'C4', 'C5'],
      action: 'summary',
      tutorMessage: 'Well done!',
      evidenceNote: 'Complete trace provided.'
    });
    assert.equal(deriveLabel(t2.state), UNDERSTANDING_LABELS.DEMONSTRATED);
    const summary = buildSummary(t2.state, {
      evidenceNote: '100% mastery achieved!',
      nextStep: 'Try tracing an absent target. Also practice sorting.'
    });
    assert.equal(summary.label, 'Demonstrated Understanding');
    assert.doesNotMatch(summary.reason, /%/);
    assert.equal(summary.solution, undefined);
    assert.match(summary.nextStep, /Extension:/);
  });

  it('assigns Developing for correct answer after >= 1 hint', () => {
    const r0 = createRun();
    const t1 = applyTurn(r0, 'attempt', {
      inputType: 'attempt',
      correctness: 'incorrect',
      checkpointsDemonstrated: [],
      misconception: 'linear_scan',
      action: 'clarify',
      tutorMessage: 'Clarifying question'
    });
    const t2 = applyTurn(t1.state, 'attempt', {
      inputType: 'attempt',
      correctness: 'incorrect',
      checkpointsDemonstrated: [],
      misconception: 'linear_scan',
      action: 'hint',
      tutorMessage: 'Hint 1'
    });
    const t3 = applyTurn(t2.state, 'attempt', {
      inputType: 'attempt',
      correctness: 'correct',
      checkpointsDemonstrated: ['C2', 'C3', 'C4', 'C5'],
      action: 'summary',
      tutorMessage: 'Correct!'
    });
    assert.equal(deriveLabel(t3.state), UNDERSTANDING_LABELS.DEVELOPING);
    const summary = buildSummary(t3.state, { nextStep: null });
    assert.equal(summary.label, 'Developing');
    assert.ok(summary.nextStep.length > 10);
    assert.equal(summary.solution, undefined);
  });

  it('assigns Getting Started and attaches solution when revealed', () => {
    const r0 = createRun();
    const t1 = applyTurn(r0, 'solution_request', {
      action: 'reveal',
      tutorMessage: 'Here is the worked solution.'
    });
    assert.equal(deriveLabel(t1.state), UNDERSTANDING_LABELS.GETTING_STARTED);
    const summary = buildSummary(t1.state, {});
    assert.equal(summary.label, 'Getting Started');
    assert.equal(summary.solution.expectedIndex, 5);
    assert.equal(summary.solution.inspectedCount, 3);
    assert.equal(summary.solution.steps.length, 3);
  });
});
