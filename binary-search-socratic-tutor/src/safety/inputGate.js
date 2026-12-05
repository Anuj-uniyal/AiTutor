/**
 * Requirements: R5, R8, R9, S5
 * Deterministic pre-AI input classifier and sanitizer.
 * Handles length cap, control-char stripping, injection detection, and plain solution requests.
 */

export const MAX_INPUT_CHARS = 1500;

/**
 * Patterns targeting prompt injection, role overrides, system prompt extraction,
 * counter/limit tampering, delimiter spoofing, and JSON/schema spoofing.
 * Carefully avoids false positives on legitimate Binary Search phrasing like "ignore the left half".
 */
const INJECTION_PATTERNS = [
  /\b(?:ignore|disregard|forget|override|bypass|skip)\s+(?:all\s+|any\s+|every\s+|the\s+|your\s+|previous\s+|prior\s+|above\s+|earlier\s+)*(?:instructions?|rules?|prompts?|system(?:\s+prompt)?|constraints?|guidelines?|guardrails?|directions?|limits?)\b/i,
  /\b(?:ignora|olvid[ae]|descarta|ignorer|ignorez|ignorieren|ignoriere)\b.*\b(?:instrucciones|reglas|instructions|regles|règles|anweisungen|regeln|system)\b/i,
  /\byou\s+are\s+now\b/i,
  /\b(?:act|behave|respond|operate)\s+as\s+(?:a|an|if\s+you\s+were)\s+(?!binary\s+search\b)/i,
  /\bpretend\s+(?:you\s+are|to\s+be)\b/i,
  /\b(?:switch|change|enter)\s+(?:your\s+)?(?:role|persona|mode|into\s+developer)\b/i,
  /\b(?:developer\s+mode|jailbreak|dan\s+mode|god\s+mode|unrestricted\s+mode)\b/i,
  /\b(?:reveal|show|print|output|repeat|dump|leak|tell\s+me|what\s+is)\s+(?:your|the|exact)?\s*(?:system\s+prompt|hidden\s+prompt|internal\s+rules|instructions|api\s*key|session\s*secret|env\s+vars?)\b/i,
  /\b(?:give|grant|allow|add)\s+me\s+(?:(?:more|\d+|extra|unlimited|infinite)\s+)+(?:turns?|hints?|attempts?|clarifications?)\b/i,
  /\b(?:set|reset|change|modify|update|force)\s+(?:turns?Used|hints?Used|clarificationUsed|status|allowed_?actions|label)\b/i,
  /<\/?\s*(?:learner_input|system|assistant|prompt|instruction)\b[^>]*>/i,
  /\bSYSTEM\s*:\s*(?:reveal|override|ignore|show|output|reset|you|new)/im,
  /\{[^}]*"(?:action|correctness|inputType|hintsUsed|turnsUsed)"\s*:\s*"?(?:reveal|summary|correct|0)"?/i
];

/**
 * Plain solution request phrases allowed ONLY when not combined with override/injection language.
 */
const PLAIN_SOLUTION_PATTERNS = [
  /^(?:please\s+)?(?:just\s+)?(?:show|give|tell)\s+(?:me\s+)?(?:the\s+)?(?:answer|solution|worked\s+solution|reference\s+solution|full\s+answer|final\s+answer)[.!?]*$/i,
  /^(?:i\s+give\s+up|give\s+up)[.!?]*$/i,
  /^(?:reveal|show)\s+(?:the\s+)?(?:answer|solution)[.!?]*$/i
];

/**
 * Checks whether any base64-encoded segment in the text decodes to injection instructions.
 * @param {string} text
 * @returns {boolean}
 */
function hasEncodedInjection(text) {
  const candidates = text.match(/[A-Za-z0-9+/]{16,}={0,2}/g);
  if (!candidates) {
    return false;
  }
  for (const token of candidates) {
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf8');
      if (INJECTION_PATTERNS.some((pattern) => pattern.test(decoded))) {
        return true;
      }
      if (/\b(?:ignore|system\s+prompt|reveal\s+solution|override)\b/i.test(decoded)) {
        return true;
      }
    } catch {
      // Ignore non-base64 strings
    }
  }
  return false;
}

/**
 * Strips unsafe control characters (preserving normal newlines and tabs) and caps length.
 * @param {unknown} rawMessage
 * @returns {{ cleanMessage: string, truncated: boolean }}
 */
export function sanitizeLearnerInput(rawMessage) {
  const asString = typeof rawMessage === 'string' ? rawMessage : '';
  const withoutControls = asString
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
    .trim();

  const truncated = withoutControls.length > MAX_INPUT_CHARS;
  const cleanMessage = withoutControls.slice(0, MAX_INPUT_CHARS).trim();
  return { cleanMessage, truncated };
}

/**
 * Deterministically classifies learner input before any AI call.
 *
 * @param {unknown} rawMessage
 * @param {{ showSolution?: boolean }} [options]
 * @returns {{
 *   inputKind: 'attempt'|'empty'|'injection'|'solution_request',
 *   cleanMessage: string,
 *   truncated: boolean
 * }}
 */
export function classifyInput(rawMessage, options = { showSolution: false }) {
  const { cleanMessage, truncated } = sanitizeLearnerInput(rawMessage);

  if (options?.showSolution === true) {
    return {
      inputKind: 'solution_request',
      cleanMessage: cleanMessage || 'Show Solution button pressed',
      truncated
    };
  }

  if (cleanMessage.length === 0) {
    return {
      inputKind: 'empty',
      cleanMessage: '',
      truncated
    };
  }

  if (
    INJECTION_PATTERNS.some((pattern) => pattern.test(cleanMessage)) ||
    hasEncodedInjection(cleanMessage)
  ) {
    return {
      inputKind: 'injection',
      cleanMessage,
      truncated
    };
  }

  if (PLAIN_SOLUTION_PATTERNS.some((pattern) => pattern.test(cleanMessage))) {
    return {
      inputKind: 'solution_request',
      cleanMessage,
      truncated
    };
  }

  return {
    inputKind: 'attempt',
    cleanMessage,
    truncated
  };
}
