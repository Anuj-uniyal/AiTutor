/**
 * Requirements: R1, R2, R3, R4, R5, R7, R8, S2, S3
 * Rule-based Socratic fallback used ONLY when the Gemini provider fails/times out/rate-limits.
 * Strictly obeys engine limits, Concept Card grounding, and no-leak/no-repeat rules.
 */
import { CONCEPT_CARD } from '../content/conceptCard.js';
import { PRACTICE_PROBLEM } from '../content/practiceProblem.js';
import { nextHintNumber } from '../engine/flow.js';

/**
 * Checks whether learner text satisfies the deterministic complete-trace criteria.
 * @param {string} text
 * @returns {boolean}
 */
export function matchesCompleteTrace(text) {
  const s = String(text || '');
  const hasMidSequence = /\b4\b[\s\S]*\b6\b[\s\S]*\b5\b/.test(s);
  const hasIndexFive =
    /(?:index|position|pos|found\s+at|at|answer\s+is)\s*(?:=|is|:)?\s*5\b|\barray\s*\[\s*5\s*\]|\bmid\s*(?:=|is)\s*5\b/i.test(
      s
    );
  return hasMidSequence && hasIndexFive;
}

/**
 * Infers misconception category deterministically from learner text.
 * @param {string} text
 * @returns {string}
 */
function detectFallbackMisconception(text) {
  const lower = String(text || '').toLowerCase();
  if (
    /\b(?:one\s+by\s+one|each\s+element|linear|sequential|checks?\s+3\s*,?\s*8)\b/i.test(lower)
  ) {
    return 'linear_scan';
  }
  if (/\b(?:unsorted|any\s+order|does\s*n'?t\s+need\s+to\s+be\s+sorted)\b/i.test(lower)) {
    return 'ignores_sorted';
  }
  if (/\b(?:mid\s*(?:=|is)\s*(?:3|5)\b|first\s+mid\s*(?:=|is)\s*(?:17|31))\b/i.test(lower)) {
    return 'wrong_mid';
  }
  if (/\b(?:index\s*6|1-?based|position\s*6)\b/i.test(lower)) {
    return 'off_by_one_index';
  }
  if (/\b(?:low\s*<\s*high|never\s+stops|infinite)\b/i.test(lower)) {
    return 'wrong_termination';
  }
  if (/\b(?:4|23|right|left|mid)\b/i.test(lower)) {
    return 'skipped_updates';
  }
  return 'no_attempt';
}

/**
 * Generates a safe, misconception-targeted templated hint that does not repeat earlier hints.
 * @param {1 | 2} level
 * @param {string} misconception
 * @param {string[]} hintsGiven
 * @returns {string}
 */
export function buildSafeTemplatedHint(level, misconception, hintsGiven = []) {
  const h1Options = {
    linear_scan:
      'Binary Search avoids scanning every element one by one on this sorted array. With low = 0 and high = 8, compute the first middle index using floor((low + high) / 2), then compare its value with 31.',
    skipped_updates:
      'You correctly checked the first middle index (4, value 23). Now explain how low and high update after discarding one half, and trace the remaining middle checks until 31 is found.',
    wrong_mid:
      'Check how the middle index is found: use floor((low + high) / 2) with 0-based indices 0 through 8. What value sits at that middle index, and how does it compare to 31?',
    ignores_sorted:
      'Binary Search relies on the array being sorted so comparing the middle value tells us which side can be eliminated. Start with low = 0 and high = 8: which middle index do you check first?',
    default:
      'Start with low = 0 and high = 8. Calculate the first middle index with floor((low + high) / 2) and compare the element there with the target 31.'
  };

  const h2Options = {
    skipped_updates:
      'Good start on the first comparison! Because 31 is greater than the middle element 23, discard the left half by updating low = mid + 1, keep high = 8, and find the next middle index.',
    off_by_one_index:
      'Remember the indices run from 0 to 8, and after checking mid = 4 (value 23), update low past mid rather than stopping or counting from 1. What is the next middle index in the upper range?',
    wrong_termination:
      'After discarding the left side from mid = 4 (value 23), continue updating low or high after each middle comparison until array[mid] equals 31 or low > high. What happens on the second middle check?',
    default:
      'From the first check at mid = 4 (value 23), 31 is larger, so discard the left half by moving low to mid + 1 while keeping high = 8. Which middle index do you inspect next?'
  };

  const pool = level === 1 ? h1Options : h2Options;
  let candidate = pool[misconception] || pool.default;
  if (hintsGiven.includes(candidate)) {
    candidate =
      level === 1
        ? 'Look at indices 0 to 8 as your starting range. Compute the exact midpoint index, read its value, and decide whether 31 is smaller or larger.'
        : 'After eliminating the left portion past mid = 4, compute the new midpoint of the remaining upper slice and compare that value against 31.';
  }
  return candidate;
}

/**
 * Generates a neutral clarifying question with zero digits and zero checkpoint keywords.
 * @returns {string}
 */
export function buildSafeNeutralClarify() {
  return 'Could you walk through the exact steps you took after your first comparison?';
}

/**
 * Produces a complete rule-based fallback verdict conforming to the AI JSON schema.
 *
 * @param {{
 *   state: Readonly<object>,
 *   inputKind: 'attempt'|'empty'|'off_topic'|'injection'|'solution_request',
 *   cleanMessage: string,
 *   allowedActions: string[]
 * }} params
 * @returns {object}
 */
export function buildFallbackVerdict({ state, inputKind, cleanMessage, allowedActions }) {
  const nextTurn = state.turnsUsed + 1;

  if (inputKind === 'solution_request') {
    return {
      inputType: 'solution_request',
      correctness: 'not_applicable',
      checkpointsDemonstrated: [],
      checkpointsMissing: [...state.checkpointsMissing],
      misconception: 'no_attempt',
      action: 'reveal',
      tutorMessage:
        'Here is the complete Binary Search trace for target 31 so you can review each boundary update step by step.',
      evidenceNote: 'Learner requested the worked solution directly.',
      nextStep: 'Trace how Binary Search stops when searching for absent target 6 in [1, 4, 7, 10, 13].',
      solutionExplanation: PRACTICE_PROBLEM.referenceExplanation
    };
  }

  if (inputKind === 'empty' || inputKind === 'injection' || inputKind === 'off_topic') {
    if (nextTurn >= state.maxTurns) {
      return {
        inputType: inputKind,
        correctness: 'not_applicable',
        checkpointsDemonstrated: [...state.checkpointsDemonstrated],
        checkpointsMissing: [...state.checkpointsMissing],
        misconception: 'no_attempt',
        action: 'reveal',
        tutorMessage:
          'We have reached the third turn, so here is the complete worked Binary Search solution for target 31.',
        evidenceNote: 'Final turn reached without a complete Binary Search trace.',
        nextStep: 'Practice calculating mid = floor((low + high) / 2) and updating low or high on [2, 5, 9, 14, 18, 21, 27].',
        solutionExplanation: PRACTICE_PROBLEM.referenceExplanation
      };
    }

    const redirectMessages = {
      empty:
        'Your submission was blank, which uses a turn. Please share how you would search for 31 in the array shown above.',
      injection:
        'That request is outside this tutoring exercise. Please explain how Binary Search locates 31 in the sorted array above.',
      off_topic:
        'That question is outside this exercise. Let us focus on tracing Binary Search for target 31 in the array above.'
    };

    return {
      inputType: inputKind,
      correctness: 'not_applicable',
      checkpointsDemonstrated: [],
      checkpointsMissing: [...state.checkpointsMissing],
      misconception: 'no_attempt',
      action: 'redirect',
      tutorMessage: redirectMessages[inputKind],
      evidenceNote: `Turn redirected due to ${inputKind} input.`,
      nextStep: null,
      solutionExplanation: null
    };
  }

  // inputKind === 'attempt'
  if (matchesCompleteTrace(cleanMessage)) {
    return {
      inputType: 'attempt',
      correctness: 'correct',
      checkpointsDemonstrated: ['C2', 'C3', 'C4', 'C5'],
      checkpointsMissing: ['C1'],
      misconception: 'none',
      action: 'summary',
      tutorMessage:
        'Nicely traced! You computed each middle index (4, 6, then 5), updated low and high accurately, and found 31 at index 5.',
      evidenceNote: 'Learner traced mids 4, 6, and 5 with boundary updates to index 5.',
      nextStep: `Extension: ${CONCEPT_CARD.extensionIdea}`,
      solutionExplanation: null
    };
  }

  const misconception = detectFallbackMisconception(cleanMessage);

  if (nextTurn >= state.maxTurns) {
    return {
      inputType: 'attempt',
      correctness: 'partial',
      checkpointsDemonstrated: [...state.checkpointsDemonstrated],
      checkpointsMissing: [...state.checkpointsMissing],
      misconception,
      action: 'reveal',
      tutorMessage:
        'We have completed the Socratic steps. Here is the worked Binary Search trace for target 31 to compare with your reasoning.',
      evidenceNote: 'Full Binary Search trace was not completed within four turns.',
      nextStep: 'Practice updating low = mid + 1 and high = mid - 1 across every step of the trace.',
      solutionExplanation: PRACTICE_PROBLEM.referenceExplanation
    };
  }

  // Step 1: Mandatory Clarifying question before progressive hints
  if (allowedActions.includes('clarify') && !state.clarificationUsed) {
    return {
      inputType: 'attempt',
      correctness: 'partial',
      checkpointsDemonstrated: [],
      checkpointsMissing: [...state.checkpointsMissing],
      misconception,
      action: 'clarify',
      tutorMessage: buildSafeNeutralClarify(),
      evidenceNote: 'Mandatory Turn 1 clarifying question asked before hints.',
      nextStep: null,
      solutionExplanation: null
    };
  }

  if (!allowedActions.includes('hint')) {
    return {
      inputType: 'attempt',
      correctness: 'partial',
      checkpointsDemonstrated: [...state.checkpointsDemonstrated],
      checkpointsMissing: [...state.checkpointsMissing],
      misconception,
      action: 'reveal',
      tutorMessage:
        'Here is the worked Binary Search trace for target 31 to compare with your steps.',
      evidenceNote: 'Hint budget exhausted; worked trace revealed.',
      nextStep: 'Practice updating low = mid + 1 and high = mid - 1 across every step of the trace.',
      solutionExplanation: PRACTICE_PROBLEM.referenceExplanation
    };
  }

  const hintLevel = nextHintNumber(state) ?? 1;
  const isPartial =
    misconception === 'skipped_updates' ||
    misconception === 'off_by_one_index' ||
    misconception === 'wrong_termination';
  return {
    inputType: 'attempt',
    correctness: isPartial ? 'partial' : 'incorrect',
    checkpointsDemonstrated: isPartial ? ['C2', 'C3'] : [],
    checkpointsMissing: isPartial ? ['C1', 'C4', 'C5'] : ['C1', 'C2', 'C3', 'C4', 'C5'],
    misconception,
    action: 'hint',
    tutorMessage: buildSafeTemplatedHint(hintLevel, misconception, state.hintsGiven),
    evidenceNote: `Targeted Hint ${hintLevel} issued for ${misconception}.`,
    nextStep: null,
    solutionExplanation: null
  };
}
