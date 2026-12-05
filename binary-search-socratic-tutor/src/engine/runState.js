/**
 * Requirements: R4, S1, S4
 * Immutable run state model and constants for the 3-turn tutoring loop.
 * Core Principle: AI judges and teaches; the application decides what is allowed.
 */
import crypto from 'node:crypto';
import { CHECKPOINT_IDS } from '../content/conceptCard.js';

export const MAX_TURNS = 3;
export const MAX_HINTS = 2;
export const MAX_CLARIFICATIONS = 1;

/**
 * Thrown when a turn is attempted after a run has already completed.
 */
export class RunCompletedError extends Error {
  /**
   * @param {string} [message]
   */
  constructor(message = 'This tutoring run has already completed. Start a new run to continue.') {
    super(message);
    this.name = 'RunCompletedError';
    this.code = 'RUN_COMPLETED';
  }
}

/**
 * Recursively freezes state arrays and object properties.
 * @template T
 * @param {T} value
 * @returns {T}
 */
export function freezeState(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const item of Object.values(value)) {
      freezeState(item);
    }
  }
  return value;
}

/**
 * Creates a fresh immutable run state.
 * Contains no PII and no database dependency.
 * @returns {Readonly<object>}
 */
export function createRun() {
  return freezeState({
    runId: crypto.randomUUID(),
    turnsUsed: 0,
    maxTurns: MAX_TURNS,
    hintsUsed: 0,
    maxHints: MAX_HINTS,
    clarificationUsed: false,
    status: 'active',
    outcome: null,
    solutionRevealed: false,
    correctAt: null,
    history: [],
    hintsGiven: [],
    misconceptions: [],
    checkpointsDemonstrated: [],
    checkpointsMissing: [...CHECKPOINT_IDS],
    lastEvidenceNote: '',
    overrideLog: []
  });
}

/**
 * Projects safe public counters for the UI and API responses.
 * @param {Readonly<object>} state
 * @returns {{ turn: number, maxTurns: number, hintsUsed: number, maxHints: number, clarificationUsed: boolean }}
 */
export function toPublicState(state) {
  return {
    turn: state.turnsUsed,
    maxTurns: state.maxTurns,
    hintsUsed: state.hintsUsed,
    maxHints: state.maxHints,
    clarificationUsed: Boolean(state.clarificationUsed)
  };
}
