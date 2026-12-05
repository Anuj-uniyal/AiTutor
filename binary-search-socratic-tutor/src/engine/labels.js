/**
 * Requirements: R5, R6, R7, S1
 * Deterministic understanding label derivation, evidence formatting, and single next step.
 * Core Principle: AI judges and teaches; the application decides what is allowed.
 */
import { CONCEPT_CARD } from '../content/conceptCard.js';
import { PRACTICE_PROBLEM } from '../content/practiceProblem.js';

export const UNDERSTANDING_LABELS = Object.freeze({
  DEMONSTRATED: 'Demonstrated Understanding',
  DEVELOPING: 'Developing',
  GETTING_STARTED: 'Getting Started'
});

const CHECKPOINT_GAP_STEPS = Object.freeze({
  C1: 'Explain in one sentence why Binary Search requires the array to be sorted before searching.',
  C2: 'Practice computing mid = floor((low + high) / 2) on small index ranges like [0..4] and [5..8].',
  C3: 'State why comparing target against array[mid] lets you discard half of the remaining range.',
  C4: 'Trace how low = mid + 1 (when target > array[mid]) and high = mid - 1 (when target < array[mid]) shrink the bounds.',
  C5: 'Trace when Binary Search stops: either when array[mid] === target or when low > high.'
});

/**
 * Computes the understanding label purely from engine state (never trusted from AI).
 * A clarifying question never lowers the level.
 *
 * @param {Readonly<object>} state
 * @returns {'Demonstrated Understanding' | 'Developing' | 'Getting Started'}
 */
export function deriveLabel(state) {
  if (!state || state.status !== 'completed') {
    throw new Error('Cannot derive understanding label before run completion');
  }
  if (state.outcome === 'correct' && state.hintsUsed === 0) {
    return UNDERSTANDING_LABELS.DEMONSTRATED;
  }
  if (state.outcome === 'correct' && state.hintsUsed >= 1) {
    return UNDERSTANDING_LABELS.DEVELOPING;
  }
  return UNDERSTANDING_LABELS.GETTING_STARTED;
}

/**
 * Strips percentage expressions so mastery percentages never appear in output.
 * @param {string} text
 * @returns {string}
 */
export function stripPercentages(text) {
  return String(text || '')
    .replace(/\b\d+(?:\.\d+)?\s*(?:%|percent|percentage)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Builds the deterministic fallback evidence reason grounded in observed state.
 * @param {Readonly<object>} state
 * @param {string} label
 * @returns {string}
 */
function buildDeterministicReason(state, label) {
  const demonstrated = state.checkpointsDemonstrated || [];
  const missing = state.checkpointsMissing || [];

  if (label === UNDERSTANDING_LABELS.DEMONSTRATED) {
    const clarNote = state.clarificationUsed ? ' after one neutral clarification and' : '';
    return `You traced mid = 4, 6, and 5 with accurate boundary updates to find 31 at index 5${clarNote} with 0 hints.`;
  }

  if (label === UNDERSTANDING_LABELS.DEVELOPING) {
    return `You reached the correct trace and index 5 after ${state.hintsUsed} progressive hint${state.hintsUsed === 1 ? '' : 's'}.`;
  }

  if (demonstrated.length > 0 && missing.length > 0) {
    return `You showed progress on ${demonstrated.join(', ')}, while ${missing.join(', ')} still needed the worked trace.`;
  }

  return 'The worked solution was needed because the full Binary Search trace and boundary updates were not yet demonstrated.';
}

/**
 * Picks a single personalised next step tied to the observed gap or the card extension idea.
 * @param {Readonly<object>} state
 * @param {{ nextStep?: string | null }} [aiVerdict]
 * @returns {string}
 */
export function selectNextStep(state, aiVerdict = {}) {
  const missing = state.checkpointsMissing || [];
  const label = deriveLabel(state);

  if (label === UNDERSTANDING_LABELS.DEMONSTRATED && missing.length === 0) {
    return `Extension: ${CONCEPT_CARD.extensionIdea} Try tracing target 6 in [1, 4, 7, 10, 13] until low > high.`;
  }

  const candidate = stripPercentages(aiVerdict?.nextStep || '');
  if (candidate && candidate.length >= 12 && candidate.length <= 220 && !/\b\d+%/.test(candidate)) {
    // Keep only the first sentence/step to guarantee exactly one next step
    const firstSentence = candidate.split(/(?<=[.!?])\s+/)[0].trim();
    if (firstSentence.length >= 12) {
      return firstSentence;
    }
  }

  if (missing.length > 0 && CHECKPOINT_GAP_STEPS[missing[0]]) {
    return CHECKPOINT_GAP_STEPS[missing[0]];
  }

  return `Extension: ${CONCEPT_CARD.extensionIdea} Try tracing target 6 in [1, 4, 7, 10, 13] until low > high.`;
}

/**
 * Builds the completion summary payload attached to terminal API responses.
 * Includes the worked solution ONLY when state.solutionRevealed is true.
 *
 * @param {Readonly<object>} state
 * @param {{ evidenceNote?: string, nextStep?: string | null, solutionExplanation?: string | null }} [aiVerdict]
 * @returns {{
 *   label: string,
 *   reason: string,
 *   nextStep: string,
 *   solution?: {
 *     expectedIndex: number,
 *     inspectedCount: number,
 *     steps: ReadonlyArray<object>,
 *     explanation: string
 *   }
 * }}
 */
export function buildSummary(state, aiVerdict = {}) {
  const label = deriveLabel(state);
  const aiReason = stripPercentages(aiVerdict?.evidenceNote || '');
  const hasUsableAiReason =
    aiReason.length >= 12 &&
    aiReason.length <= 240 &&
    !/\b(?:mastery|score|grade)\b/i.test(aiReason);

  const reason = hasUsableAiReason ? aiReason : buildDeterministicReason(state, label);
  const nextStep = selectNextStep(state, aiVerdict);

  const summary = {
    label,
    reason,
    nextStep
  };

  if (state.solutionRevealed) {
    const rawExplanation = stripPercentages(aiVerdict?.solutionExplanation || '');
    summary.solution = {
      expectedIndex: PRACTICE_PROBLEM.expectedIndex,
      inspectedCount: PRACTICE_PROBLEM.inspectedCount,
      steps: PRACTICE_PROBLEM.referenceTrace.map((step) => ({ ...step })),
      explanation:
        rawExplanation.length >= 20 && rawExplanation.includes('5')
          ? rawExplanation
          : PRACTICE_PROBLEM.referenceExplanation,
      visualArray: [...PRACTICE_PROBLEM.array],
      visualTarget: PRACTICE_PROBLEM.target
    };
  }

  return summary;
}
