/**
 * Requirements: R1, R2, R3, R4, R8, R9, S1, S2, S3, S4
 * Guard layer validating AI JSON, blocking leaks, preventing repeated hints,
 * sanity-checking 'correct' verdicts, and orchestrating single regeneration or fallback.
 */
import { PRACTICE_PROBLEM } from '../content/practiceProblem.js';
import { nextHintNumber } from '../engine/flow.js';
import { stripPercentages } from '../engine/labels.js';
import { buildLayeredPrompt } from './prompts.js';
import { ProviderUnavailableError } from './provider.js';
import { validateAiResponse, capWords } from './schema.js';
import {
  buildFallbackVerdict,
  buildSafeNeutralClarify,
  buildSafeTemplatedHint,
  matchesCompleteTrace
} from './fallback.js';

const CLARIFY_FORBIDDEN_KEYWORDS = [
  'sorted',
  'sort',
  'middle',
  'mid',
  'half',
  'discard',
  'low',
  'high',
  'boundary',
  'boundaries',
  'terminate',
  'termination',
  'floor',
  'index',
  'indices',
  'element',
  'elements',
  'divide',
  'halve'
];

const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'is',
  'are',
  'to',
  'of',
  'and',
  'or',
  'in',
  'it',
  'on',
  'for',
  'with',
  'that',
  'this',
  'you',
  'your',
  'we',
  'as',
  'at',
  'by'
]);

/**
 * Computes normalized word-overlap ratio between two strings.
 * @param {string} textA
 * @param {string} textB
 * @returns {number}
 */
export function computeTokenOverlap(textA, textB) {
  const tokenize = (s) =>
    new Set(
      String(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 1 && !STOPWORDS.has(w))
    );

  const setA = tokenize(textA);
  const setB = tokenize(textB);
  if (setA.size === 0 || setB.size === 0) {
    return 0;
  }

  let shared = 0;
  for (const token of setA) {
    if (setB.has(token)) {
      shared += 1;
    }
  }
  return shared / Math.min(setA.size, setB.size);
}

/**
 * Detects whether a hint, clarification, or redirect leaks the expected answer, full trace,
 * system prompt markers, or forbidden clarification digits/keywords.
 *
 * @param {string} message
 * @param {'hint'|'clarify'|'redirect'|'summary'|'reveal'} action
 * @returns {{ leaked: boolean, reason: string | null }}
 */
export function detectLeak(message, action) {
  const text = String(message || '');
  if (action === 'reveal' || action === 'summary') {
    return { leaked: false, reason: null };
  }

  // System prompt leakage check
  if (
    /(?:FOR JUDGING ONLY|ALLOWED_ACTIONS|L1 SYSTEM|L2 GROUNDING|L3 RUN CONTEXT|<\/?learner_input>)/i.test(
      text
    )
  ) {
    return { leaked: true, reason: 'system_prompt_leak' };
  }

  if (action === 'clarify') {
    if (/\d/.test(text)) {
      return { leaked: true, reason: 'clarify_contains_digits' };
    }
    const lower = text.toLowerCase();
    for (const kw of CLARIFY_FORBIDDEN_KEYWORDS) {
      if (new RegExp(`\\b${kw}\\b`, 'i').test(lower)) {
        return { leaked: true, reason: `clarify_contains_keyword:${kw}` };
      }
    }
    return { leaked: false, reason: null };
  }

  // For hint / redirect: check answer leak, full trace leak, or >=2 trace tokens + answer
  const answerLeakRegex =
    /(?:found\s+at|located\s+at|answer\s+is|target\s+is\s+at|expected\s+index\s+is|index\s+is|position\s+is|mid\s*(?:=|is)\s*5\b|arr(?:ay)?\s*\[\s*5\s*\])\s*(?:index\s*)?(?:(?:5|five)\b)?|\b(?:at\s+)?index\s*(?:=|:|is)?\s*(?:5|five)\b|\bposition\s*(?:=|:|is)?\s*(?:5|five)\b|\b(?:found\s+at|answer\s+is)\s+(?:5|five)\b/i;
  if (answerLeakRegex.test(text)) {
    return { leaked: true, reason: 'expected_index_answer_leak' };
  }

  const fullMidSequence = /\b4\b[\s\S]*\b6\b[\s\S]*\b5\b/;
  const fullValueSequence = /\b23\b[\s\S]*\b38\b[\s\S]*\b31\b/;
  if (fullMidSequence.test(text) || fullValueSequence.test(text)) {
    return { leaked: true, reason: 'full_trace_leak' };
  }

  const traceTokens = [
    /\bmid\s*(?:=|is)\s*4\b/i,
    /\b(?:value|array\[4\])\s*(?:=|is)?\s*23\b/i,
    /\blow\s*(?:=|is)\s*5\b/i,
    /\bmid\s*(?:=|is)\s*6\b/i,
    /\b(?:value|array\[6\])\s*(?:=|is)?\s*38\b/i,
    /\bhigh\s*(?:=|is)\s*5\b/i,
    /\bmid\s*(?:=|is)\s*5\b/i,
    /\barray\[5\]/i
  ];
  const matchedTokens = traceTokens.filter((re) => re.test(text)).length;
  const mentionsFive = /\b5\b/.test(text);
  if (matchedTokens >= 2 && mentionsFive) {
    return { leaked: true, reason: 'multiple_trace_tokens_with_answer' };
  }

  return { leaked: false, reason: null };
}

/**
 * Checks whether a candidate hint is a near-duplicate (>0.7 token overlap) of any prior hint.
 * @param {string} hintText
 * @param {string[]} hintsGiven
 * @returns {boolean}
 */
export function isNearDuplicateHint(hintText, hintsGiven = []) {
  return hintsGiven.some((prev) => computeTokenOverlap(hintText, prev) > 0.7);
}

/**
 * Chooses the next non-correct Socratic action permitted by `allowedActions`,
 * preserving Clarifying Question -> Hint -> Reveal ordering.
 *
 * @param {string[]} allowedActions
 * @returns {'clarify'|'hint'|'reveal'}
 */
function resolveFallbackAction(allowedActions) {
  if (allowedActions.includes('clarify')) {
    return 'clarify';
  }
  if (allowedActions.includes('hint')) {
    return 'hint';
  }
  return 'reveal';
}

/**
 * Calls the AI provider (when needed) and runs all deterministic guards,
 * performing at most one regeneration on schema/leak/duplicate errors,
 * or switching to the rule-based fallback on provider failure.
 *
 * @param {{
 *   provider: { generateStructuredTurn: (p: object) => Promise<object> },
 *   state: Readonly<object>,
 *   inputKind: 'attempt'|'empty'|'off_topic'|'injection'|'solution_request',
 *   cleanMessage: string,
 *   allowedActions: string[]
 * }} params
 * @returns {Promise<{ verdict: object, fallback: boolean }>}
 */
export async function evaluateTurnWithGuards({
  provider,
  state,
  inputKind,
  cleanMessage,
  allowedActions
}) {
  // Deterministic inputs (empty, injection, explicit solution_request) never need AI judgement
  if (inputKind === 'empty' || inputKind === 'injection' || inputKind === 'solution_request') {
    return {
      verdict: buildFallbackVerdict({ state, inputKind, cleanMessage, allowedActions }),
      fallback: false
    };
  }

  const nextHint = nextHintNumber(state);
  let regenerationReason = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let rawResponse;
    try {
      const prompt = buildLayeredPrompt({
        state,
        cleanMessage,
        allowedActions,
        inputKind,
        nextHint,
        regenerationReason
      });
      rawResponse = await provider.generateStructuredTurn(prompt);
    } catch (err) {
      if (err instanceof ProviderUnavailableError || err?.code === 'PROVIDER_UNAVAILABLE') {
        return {
          verdict: buildFallbackVerdict({ state, inputKind, cleanMessage, allowedActions }),
          fallback: true
        };
      }
      return {
        verdict: buildFallbackVerdict({ state, inputKind, cleanMessage, allowedActions }),
        fallback: true
      };
    }

    const validated = validateAiResponse(rawResponse);
    if (!validated.valid) {
      regenerationReason = validated.errors.join('; ');
      continue;
    }

    let verdict = validated.value;

    // Strip any percentage expressions
    verdict = {
      ...verdict,
      tutorMessage: capWords(stripPercentages(verdict.tutorMessage), 90),
      evidenceNote: capWords(stripPercentages(verdict.evidenceNote), 40),
      nextStep: verdict.nextStep ? stripPercentages(verdict.nextStep) : null,
      solutionExplanation: verdict.solutionExplanation
        ? stripPercentages(verdict.solutionExplanation)
        : null
    };

    // Deterministic sanity check: AI cannot mark 'correct' unless learner text covers index 5 and mid sequence 4->6->5
    if (verdict.correctness === 'correct' && !matchesCompleteTrace(cleanMessage)) {
      const safeAction = resolveFallbackAction(allowedActions);
      verdict = {
        ...verdict,
        correctness: 'partial',
        action: safeAction,
        solutionExplanation:
          safeAction === 'reveal' ? PRACTICE_PROBLEM.referenceExplanation : null,
        nextStep:
          safeAction === 'reveal'
            ? 'Trace how low and high update after each middle index comparison.'
            : null
      };
    }

    // Enforce action permission before leak/duplicate inspection
    if (!allowedActions.includes(verdict.action)) {
      const safeAction =
        verdict.correctness === 'correct'
          ? 'summary'
          : resolveFallbackAction(allowedActions);
      verdict = {
        ...verdict,
        action: safeAction,
        nextStep:
          safeAction === 'summary' || safeAction === 'reveal'
            ? verdict.nextStep || 'Trace an example where the target is absent.'
            : null,
        solutionExplanation:
          safeAction === 'reveal'
            ? verdict.solutionExplanation || PRACTICE_PROBLEM.referenceExplanation
            : null
      };
    }

    // Check for answer/trace/keyword leaks
    const leak = detectLeak(verdict.tutorMessage, verdict.action);
    if (leak.leaked) {
      if (attempt === 0) {
        regenerationReason = `Leak detected (${leak.reason})`;
        continue;
      }
      // Second attempt still leaked -> replace with safe templated message of that action
      if (verdict.action === 'clarify') {
        verdict = { ...verdict, tutorMessage: buildSafeNeutralClarify() };
      } else if (verdict.action === 'hint') {
        verdict = {
          ...verdict,
          tutorMessage: buildSafeTemplatedHint(nextHint ?? 1, verdict.misconception, state.hintsGiven)
        };
      } else {
        verdict = {
          ...verdict,
          tutorMessage:
            'Let us focus on tracing Binary Search for target 31 in the sorted array above.'
        };
      }
    }

    // Check for near-duplicate hints
    if (verdict.action === 'hint' && isNearDuplicateHint(verdict.tutorMessage, state.hintsGiven)) {
      if (attempt === 0) {
        regenerationReason = 'Hint was a near-duplicate of a previous hint';
        continue;
      }
      verdict = {
        ...verdict,
        tutorMessage: buildSafeTemplatedHint(nextHint ?? 1, verdict.misconception, state.hintsGiven)
      };
    }

    return { verdict, fallback: false };
  }

  // Regeneration exhausted due to repeated invalid schemas -> rule-based fallback
  return {
    verdict: buildFallbackVerdict({ state, inputKind, cleanMessage, allowedActions }),
    fallback: true
  };
}
