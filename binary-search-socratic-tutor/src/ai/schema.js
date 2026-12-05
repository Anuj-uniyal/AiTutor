/**
 * Requirements: R2, R8, S2, S3
 * Strict hand-written validator and markup sanitizer for structured AI JSON responses.
 */
import { CHECKPOINT_IDS, MISCONCEPTION_CATEGORIES } from '../content/conceptCard.js';

const VALID_INPUT_TYPES = new Set([
  'attempt',
  'empty',
  'off_topic',
  'injection',
  'solution_request'
]);
const VALID_CORRECTNESS = new Set(['correct', 'partial', 'incorrect', 'not_applicable']);
const VALID_ACTIONS = new Set(['summary', 'clarify', 'hint', 'redirect', 'reveal']);
const VALID_CHECKPOINTS = new Set(CHECKPOINT_IDS);
const VALID_MISCONCEPTIONS = new Set(MISCONCEPTION_CATEGORIES);

const ALLOWED_KEYS = new Set([
  'inputType',
  'correctness',
  'checkpointsDemonstrated',
  'checkpointsMissing',
  'misconception',
  'action',
  'tutorMessage',
  'evidenceNote',
  'nextStep',
  'solutionExplanation'
]);

/**
 * Strips HTML tags and common Markdown formatting characters from model output.
 * @param {string} text
 * @returns {string}
 */
export function stripMarkup(text) {
  if (typeof text !== 'string') {
    return '';
  }
  return text
    .replace(/<[^>]*>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Counts whitespace-delimited words in a string.
 * @param {string} text
 * @returns {number}
 */
export function countWords(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

/**
 * Truncates text cleanly to at most maxWords words.
 * @param {string} text
 * @param {number} maxWords
 * @returns {string}
 */
export function capWords(text, maxWords) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) {
    return words.join(' ');
  }
  return words.slice(0, maxWords).join(' ');
}

/**
 * Strictly validates an AI JSON response against the prescribed schema.
 * Sanitizes HTML/Markdown from text fields before length/presence checks.
 *
 * @param {unknown} raw
 * @returns {{ valid: boolean, errors: string[], value: object | null }}
 */
export function validateAiResponse(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['Response must be a JSON object'], value: null };
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) {
      errors.push(`Unexpected property: ${key}`);
    }
  }
  for (const reqKey of ALLOWED_KEYS) {
    if (!(reqKey in raw)) {
      errors.push(`Missing required property: ${reqKey}`);
    }
  }

  if (!VALID_INPUT_TYPES.has(raw.inputType)) {
    errors.push(`Invalid inputType: ${String(raw.inputType)}`);
  }
  if (!VALID_CORRECTNESS.has(raw.correctness)) {
    errors.push(`Invalid correctness: ${String(raw.correctness)}`);
  }

  if (!Array.isArray(raw.checkpointsDemonstrated)) {
    errors.push('checkpointsDemonstrated must be an array');
  } else if (raw.checkpointsDemonstrated.some((id) => !VALID_CHECKPOINTS.has(id))) {
    errors.push('checkpointsDemonstrated contains invalid checkpoint ID');
  }

  if (!Array.isArray(raw.checkpointsMissing)) {
    errors.push('checkpointsMissing must be an array');
  } else if (raw.checkpointsMissing.some((id) => !VALID_CHECKPOINTS.has(id))) {
    errors.push('checkpointsMissing contains invalid checkpoint ID');
  }

  if (!VALID_MISCONCEPTIONS.has(raw.misconception)) {
    errors.push(`Invalid misconception: ${String(raw.misconception)}`);
  }
  if (!VALID_ACTIONS.has(raw.action)) {
    errors.push(`Invalid action: ${String(raw.action)}`);
  }

  const tutorMessage = typeof raw.tutorMessage === 'string' ? stripMarkup(raw.tutorMessage) : null;
  if (!tutorMessage) {
    errors.push('tutorMessage must be a non-empty string');
  } else if (countWords(tutorMessage) > 90) {
    errors.push(`tutorMessage exceeds 90 words (${countWords(tutorMessage)})`);
  }

  const evidenceNote = typeof raw.evidenceNote === 'string' ? stripMarkup(raw.evidenceNote) : null;
  if (evidenceNote === null) {
    errors.push('evidenceNote must be a string');
  } else if (countWords(evidenceNote) > 40) {
    errors.push(`evidenceNote exceeds 40 words (${countWords(evidenceNote)})`);
  }

  const requiresNextStep = raw.action === 'summary' || raw.action === 'reveal';
  const nextStep = raw.nextStep === null ? null : typeof raw.nextStep === 'string' ? stripMarkup(raw.nextStep) : undefined;
  if (nextStep === undefined) {
    errors.push('nextStep must be string or null');
  } else if (requiresNextStep && (!nextStep || nextStep.length === 0)) {
    errors.push('nextStep is required when action is summary or reveal');
  }

  const requiresSolution = raw.action === 'reveal';
  const solutionExplanation =
    raw.solutionExplanation === null
      ? null
      : typeof raw.solutionExplanation === 'string'
        ? stripMarkup(raw.solutionExplanation)
        : undefined;
  if (solutionExplanation === undefined) {
    errors.push('solutionExplanation must be string or null');
  } else if (requiresSolution && (!solutionExplanation || solutionExplanation.length === 0)) {
    errors.push('solutionExplanation is required when action is reveal');
  } else if (!requiresSolution && solutionExplanation !== null) {
    errors.push('solutionExplanation must be null unless action is reveal');
  }

  if (errors.length > 0) {
    return { valid: false, errors, value: null };
  }

  return {
    valid: true,
    errors: [],
    value: {
      inputType: raw.inputType,
      correctness: raw.correctness,
      checkpointsDemonstrated: [...new Set(raw.checkpointsDemonstrated)],
      checkpointsMissing: [...new Set(raw.checkpointsMissing)],
      misconception: raw.misconception,
      action: raw.action,
      tutorMessage,
      evidenceNote,
      nextStep,
      solutionExplanation
    }
  };
}
