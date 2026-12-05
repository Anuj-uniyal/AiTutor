/**
 * Requirements: R2, R5, R10
 * Frozen fixed practice problem and pure deterministic Binary Search tracer.
 */

/**
 * Computes the step-by-step Binary Search trace on a sorted array for a target.
 * Uses integer floor mid = Math.floor((low + high) / 2).
 *
 * @param {number[]} array - Sorted numeric array
 * @param {number} target - Target number to locate
 * @returns {{
 *   array: number[],
 *   target: number,
 *   foundIndex: number,
 *   inspectedCount: number,
 *   steps: Array<{
 *     step: number,
 *     low: number,
 *     high: number,
 *     mid: number,
 *     value: number,
 *     comparison: 'equal' | 'greater' | 'less',
 *     decision: 'found' | 'discard_left' | 'discard_right',
 *     nextLow: number,
 *     nextHigh: number
 *   }>
 * }}
 */
export function computeTrace(array, target) {
  if (!Array.isArray(array)) {
    throw new TypeError('array must be an array');
  }
  const steps = [];
  let low = 0;
  let high = array.length - 1;
  let foundIndex = -1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const value = array[mid];

    if (value === target) {
      steps.push({
        step: steps.length + 1,
        low,
        high,
        mid,
        value,
        comparison: 'equal',
        decision: 'found',
        nextLow: low,
        nextHigh: high
      });
      foundIndex = mid;
      break;
    }

    if (target > value) {
      const nextLow = mid + 1;
      steps.push({
        step: steps.length + 1,
        low,
        high,
        mid,
        value,
        comparison: 'greater',
        decision: 'discard_left',
        nextLow,
        nextHigh: high
      });
      low = nextLow;
    } else {
      const nextHigh = mid - 1;
      steps.push({
        step: steps.length + 1,
        low,
        high,
        mid,
        value,
        comparison: 'less',
        decision: 'discard_right',
        nextLow: low,
        nextHigh
      });
      high = nextHigh;
    }
  }

  return {
    array: [...array],
    target,
    foundIndex,
    inspectedCount: steps.length,
    steps
  };
}

const FIXED_ARRAY = Object.freeze([3, 8, 12, 17, 23, 31, 38, 42, 56]);
const FIXED_TARGET = 31;
const COMPUTED_FIXED = computeTrace(FIXED_ARRAY, FIXED_TARGET);

/**
 * Frozen fixed practice problem shown throughout every run.
 */
export const PRACTICE_PROBLEM = Object.freeze({
  array: FIXED_ARRAY,
  target: FIXED_TARGET,
  expectedIndex: COMPUTED_FIXED.foundIndex,
  inspectedCount: COMPUTED_FIXED.inspectedCount,
  referenceTrace: Object.freeze(COMPUTED_FIXED.steps.map((s) => Object.freeze(s))),
  referenceExplanation:
    'Start with low = 0 and high = 8. Iteration 1: mid = floor((0+8)/2) = 4, array[4] = 23. Since 31 > 23, discard the left half (indices 0..4) and set low = 5. Iteration 2: mid = floor((5+8)/2) = 6, array[6] = 38. Since 31 < 38, discard the right half (indices 6..8) and set high = 5. Iteration 3: mid = floor((5+5)/2) = 5, array[5] = 31, so target 31 is found at index 5 after 3 middle-element inspections.'
});

/**
 * Returns only the public problem payload (array and target) without leaking answer or trace.
 * @returns {{ array: number[], target: number }}
 */
export function getPublicProblem() {
  return {
    array: [...PRACTICE_PROBLEM.array],
    target: PRACTICE_PROBLEM.target
  };
}
