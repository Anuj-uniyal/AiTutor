/**
 * Requirements: R3, R4, R5, S1, S4
 * Deterministic flow controller enforcing turns, hints, clarifications, and reveals.
 * Core Principle: AI judges and teaches; the application decides what is allowed.
 */
import { CHECKPOINT_IDS } from '../content/conceptCard.js';
import { MAX_HINTS, MAX_TURNS, RunCompletedError, freezeState } from './runState.js';

const ALL_INPUT_KINDS = new Set([
  'attempt',
  'empty',
  'off_topic',
  'injection',
  'solution_request'
]);

/**
 * Computes which actions the engine permits for the next turn given current state and inputKind.
 * Throws RunCompletedError if the run is already finished.
 *
 * @param {Readonly<object>} state
 * @param {'attempt'|'empty'|'off_topic'|'injection'|'solution_request'} inputKind
 * @returns {Array<'summary'|'clarify'|'hint'|'redirect'|'reveal'>}
 */
export function decideAllowedActions(state, inputKind) {
  if (!state || typeof state !== 'object') {
    throw new TypeError('state must be an object');
  }
  if (!ALL_INPUT_KINDS.has(inputKind)) {
    throw new TypeError(`Unsupported inputKind: ${String(inputKind)}`);
  }
  if (state.status === 'completed' || state.turnsUsed >= MAX_TURNS) {
    throw new RunCompletedError();
  }

  const nextTurn = state.turnsUsed + 1;

  if (inputKind === 'solution_request') {
    return ['reveal'];
  }

  if (inputKind === 'empty' || inputKind === 'injection' || inputKind === 'off_topic') {
    return nextTurn >= MAX_TURNS ? ['reveal'] : ['redirect'];
  }

  // inputKind === 'attempt'
  if (nextTurn >= MAX_TURNS) {
    return ['summary', 'reveal'];
  }

  const allowed = ['summary'];

  // Mandatory Step 1: Clarifying question must precede any progressive hints.
  if (!state.clarificationUsed) {
    allowed.push('clarify');
    allowed.push('redirect');
    return allowed;
  }

  // Step 2 & 3: Issue Hint 1 then Hint 2 after clarification has been completed.
  if (state.hintsUsed < MAX_HINTS) {
    allowed.push('hint');
  }

  // AI may determine an attempt is off-topic prior to final turn.
  allowed.push('redirect');

  return allowed;
}

/**
 * Returns the 1-based hint number (1 or 2) that would be issued next, or null if clarify/terminal comes first.
 * @param {Readonly<object>} state
 * @returns {1 | 2 | null}
 */
export function nextHintNumber(state) {
  if (state.status === 'completed' || state.turnsUsed >= MAX_TURNS) {
    return null;
  }
  if (state.turnsUsed + 1 >= MAX_TURNS) {
    return null;
  }
  if (!state.clarificationUsed) {
    return null;
  }
  if (state.hintsUsed >= MAX_HINTS) {
    return null;
  }
  return /** @type {1 | 2} */ (state.hintsUsed + 1);
}

/**
 * Applies a turn transition and overrides any AI action that violates engine permissions.
 *
 * @param {Readonly<object>} state
 * @param {'attempt'|'empty'|'off_topic'|'injection'|'solution_request'} inputKind
 * @param {{
 *   inputType?: string,
 *   correctness?: string,
 *   checkpointsDemonstrated?: string[],
 *   checkpointsMissing?: string[],
 *   misconception?: string,
 *   action?: string,
 *   tutorMessage?: string,
 *   evidenceNote?: string
 * }} aiVerdict
 * @param {string} [learnerExcerpt]
 * @returns {{ state: Readonly<object>, appliedAction: string, overrideReason: string | null }}
 */
export function applyTurn(state, inputKind, aiVerdict = {}, learnerExcerpt = '') {
  const allowedActions = decideAllowedActions(state, inputKind);
  const nextTurn = state.turnsUsed + 1;
  const requestedAction = aiVerdict?.action ?? 'unknown';

  let appliedAction = requestedAction;
  let overrideReason = null;

  if (inputKind === 'solution_request') {
    appliedAction = 'reveal';
    if (requestedAction !== 'reveal') {
      overrideReason = `solution_request requires reveal (AI requested ${requestedAction})`;
    }
  } else if (inputKind === 'empty' || inputKind === 'injection' || inputKind === 'off_topic') {
    const forced = nextTurn >= MAX_TURNS ? 'reveal' : 'redirect';
    appliedAction = forced;
    if (requestedAction !== forced) {
      overrideReason = `${inputKind} on turn ${nextTurn} requires ${forced} (AI requested ${requestedAction})`;
    }
  } else {
    // inputKind === 'attempt'
    const isAiOffTopic = aiVerdict?.inputType === 'off_topic';
    const isCorrect = aiVerdict?.correctness === 'correct';

    if (isAiOffTopic) {
      const forced = nextTurn >= MAX_TURNS ? 'reveal' : 'redirect';
      appliedAction = forced;
      if (requestedAction !== forced) {
        overrideReason = `off_topic attempt on turn ${nextTurn} requires ${forced} (AI requested ${requestedAction})`;
      }
    } else if (isCorrect) {
      appliedAction = 'summary';
      if (requestedAction !== 'summary') {
        overrideReason = `correct answer requires summary (AI requested ${requestedAction})`;
      }
    } else if (nextTurn >= MAX_TURNS) {
      appliedAction = 'reveal';
      if (requestedAction !== 'reveal') {
        overrideReason = `turn ${MAX_TURNS} non-correct attempt forces reveal (AI requested ${requestedAction})`;
      }
    } else {
      // Clarify -> Hint 1 -> Hint 2 progression prior to terminal turn
      const permittedNonTerminal = new Set(['clarify', 'hint'].filter((a) => allowedActions.includes(a)));
      if (permittedNonTerminal.has(requestedAction)) {
        appliedAction = requestedAction;
      } else {
        appliedAction = allowedActions.includes('clarify')
          ? 'clarify'
          : allowedActions.includes('hint')
            ? 'hint'
            : 'reveal';
        overrideReason = `AI requested disallowed action '${requestedAction}' for turn ${nextTurn} non-correct attempt; applied '${appliedAction}'`;
      }
    }
  }

  const isTerminal = appliedAction === 'summary' || appliedAction === 'reveal';
  const nextHintsUsed = appliedAction === 'hint' ? state.hintsUsed + 1 : state.hintsUsed;
  const nextClarificationUsed = appliedAction === 'clarify' ? true : state.clarificationUsed;

  const demonstratedSet = new Set(state.checkpointsDemonstrated || []);
  if (inputKind === 'attempt' && Array.isArray(aiVerdict?.checkpointsDemonstrated)) {
    for (const cp of aiVerdict.checkpointsDemonstrated) {
      if (CHECKPOINT_IDS.includes(cp)) {
        demonstratedSet.add(cp);
      }
    }
  }
  const checkpointsDemonstrated = CHECKPOINT_IDS.filter((id) => demonstratedSet.has(id));
  const checkpointsMissing = CHECKPOINT_IDS.filter((id) => !demonstratedSet.has(id));

  const nextMisconceptions = [...(state.misconceptions || [])];
  if (
    aiVerdict?.misconception &&
    aiVerdict.misconception !== 'none' &&
    !nextMisconceptions.includes(aiVerdict.misconception)
  ) {
    nextMisconceptions.push(aiVerdict.misconception);
  }

  const nextHintsGiven =
    appliedAction === 'hint' && typeof aiVerdict?.tutorMessage === 'string'
      ? [...state.hintsGiven, aiVerdict.tutorMessage]
      : [...state.hintsGiven];

  const compactLearner = String(learnerExcerpt || '').trim().slice(0, 140);
  const nextHistory = [
    ...state.history,
    {
      turn: nextTurn,
      inputKind,
      learnerExcerpt: compactLearner,
      action: appliedAction,
      tutorMessage: String(aiVerdict?.tutorMessage || '').slice(0, 420),
      misconception: aiVerdict?.misconception || 'none'
    }
  ];

  const nextOverrideLog = overrideReason
    ? [
        ...state.overrideLog,
        {
          turn: nextTurn,
          requestedAction,
          appliedAction,
          reason: overrideReason
        }
      ]
    : [...state.overrideLog];

  const nextState = freezeState({
    ...state,
    turnsUsed: nextTurn,
    hintsUsed: nextHintsUsed,
    clarificationUsed: nextClarificationUsed,
    status: isTerminal ? 'completed' : 'active',
    outcome: appliedAction === 'summary' ? 'correct' : appliedAction === 'reveal' ? 'revealed' : null,
    solutionRevealed: appliedAction === 'reveal' ? true : state.solutionRevealed,
    correctAt: appliedAction === 'summary' ? nextTurn : state.correctAt,
    history: nextHistory,
    hintsGiven: nextHintsGiven,
    misconceptions: nextMisconceptions,
    checkpointsDemonstrated,
    checkpointsMissing,
    lastEvidenceNote: String(aiVerdict?.evidenceNote || state.lastEvidenceNote || '').slice(0, 240),
    overrideLog: nextOverrideLog
  });

  return {
    state: nextState,
    appliedAction,
    overrideReason
  };
}
