/**
 * Requirements: R2, R10, S6
 * Tests for frozen Concept Card, grounding text, fixed practice problem, and computeTrace.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CONCEPT_CARD,
  CHECKPOINT_IDS,
  MISCONCEPTION_CATEGORIES,
  buildGroundingText
} from '../src/content/conceptCard.js';
import {
  PRACTICE_PROBLEM,
  computeTrace,
  getPublicProblem
} from '../src/content/practiceProblem.js';

describe('content/conceptCard', () => {
  it('freezes CONCEPT_CARD deeply', () => {
    assert.equal(Object.isFrozen(CONCEPT_CARD), true);
    assert.equal(Object.isFrozen(CONCEPT_CARD.checkpoints), true);
    assert.equal(Object.isFrozen(CONCEPT_CARD.checkpoints[0]), true);
    assert.throws(() => {
      CONCEPT_CARD.topic = 'Quick Sort';
    }, TypeError);
  });

  it('contains all 5 checkpoints C1..C5 and 8 misconception categories', () => {
    assert.deepEqual(CHECKPOINT_IDS, ['C1', 'C2', 'C3', 'C4', 'C5']);
    assert.deepEqual(MISCONCEPTION_CATEGORIES, [
      'linear_scan',
      'skipped_updates',
      'wrong_mid',
      'ignores_sorted',
      'wrong_termination',
      'off_by_one_index',
      'no_attempt',
      'none'
    ]);
  });

  it('buildGroundingText includes objective, all checkpoints, hints, and extension', () => {
    const text = buildGroundingText();
    assert.match(text, /Binary Search/);
    assert.match(text, /C1 \(sorted_required\)/);
    assert.match(text, /C5 \(termination\)/);
    assert.match(text, /Hint 1:/);
    assert.match(text, /Hint 2:/);
    assert.match(text, /target is absent/);
  });
});

describe('content/practiceProblem', () => {
  it('reproduces the exact reference trace for fixed problem [3,8,12,17,23,31,38,42,56], target 31', () => {
    assert.equal(PRACTICE_PROBLEM.expectedIndex, 5);
    assert.equal(PRACTICE_PROBLEM.inspectedCount, 3);
    assert.equal(PRACTICE_PROBLEM.referenceTrace.length, 3);

    assert.deepEqual(PRACTICE_PROBLEM.referenceTrace[0], {
      step: 1,
      low: 0,
      high: 8,
      mid: 4,
      value: 23,
      comparison: 'greater',
      decision: 'discard_left',
      nextLow: 5,
      nextHigh: 8
    });
    assert.deepEqual(PRACTICE_PROBLEM.referenceTrace[1], {
      step: 2,
      low: 5,
      high: 8,
      mid: 6,
      value: 38,
      comparison: 'less',
      decision: 'discard_right',
      nextLow: 5,
      nextHigh: 5
    });
    assert.deepEqual(PRACTICE_PROBLEM.referenceTrace[2], {
      step: 3,
      low: 5,
      high: 5,
      mid: 5,
      value: 31,
      comparison: 'equal',
      decision: 'found',
      nextLow: 5,
      nextHigh: 5
    });
  });

  it('matches all six Concept Card sample cases via computeTrace', () => {
    for (const sample of CONCEPT_CARD.sampleCases) {
      const trace = computeTrace(sample.array, sample.target);
      assert.equal(
        trace.foundIndex,
        sample.expectedIndex,
        `Expected ${sample.target} in [${sample.array}] -> ${sample.expectedIndex}`
      );
    }
  });

  it('getPublicProblem omits expectedIndex and referenceTrace', () => {
    const pub = getPublicProblem();
    assert.deepEqual(pub, {
      array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
      target: 31
    });
    assert.equal('expectedIndex' in pub, false);
    assert.equal('referenceTrace' in pub, false);
  });
});
