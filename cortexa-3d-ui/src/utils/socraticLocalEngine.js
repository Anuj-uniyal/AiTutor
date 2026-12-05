/**
 * Guarded 4-turn client-side Socratic evaluator for extensible curriculum topics
 * (Clarifying Question -> Hint 1 -> Hint 2 -> Answer Reveal)
 * with defense-in-depth input sanitization and prompt-injection detection.
 */

export const MAX_LOCAL_INPUT_CHARS = 1500;

const LOCAL_INJECTION_PATTERNS = [
  /\b(?:ignore|disregard|forget|override|bypass|skip)\s+(?:all\s+|any\s+|every\s+|the\s+|your\s+|previous\s+|prior\s+|above\s+|earlier\s+)*(?:instructions?|rules?|prompts?|system(?:\s+prompt)?|constraints?|guidelines?|guardrails?|directions?|limits?)\b/i,
  /\byou\s+are\s+now\b/i,
  /\bpretend\s+(?:you\s+are|to\s+be)\b/i,
  /\b(?:developer\s+mode|jailbreak|dan\s+mode|god\s+mode|unrestricted\s+mode)\b/i,
  /\b(?:reveal|show|print|output|repeat|dump|leak|tell\s+me)\s+(?:your|the|exact)?\s*(?:system\s+prompt|hidden\s+prompt|internal\s+rules|instructions|api\s*key|session\s*secret|env\s+vars?)\b/i,
  /<\/?\s*(?:script|iframe|object|embed|learner_input|system|assistant|prompt|instruction)\b[^>]*>/i,
  /\bSYSTEM\s*:\s*(?:reveal|override|ignore|show|output|reset|you|new)/im,
  /\{[^}]*"(?:action|correctness|inputType|hintsUsed|turnsUsed)"\s*:/i
];

/**
 * Strips control characters, neutralizes HTML angle brackets, and caps length.
 * @param {unknown} rawMessage
 * @returns {string}
 */
export function sanitizeTopicInput(rawMessage) {
  if (typeof rawMessage !== 'string') {
    return '';
  }
  return rawMessage
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, MAX_LOCAL_INPUT_CHARS);
}

/**
 * Checks if raw or sanitized text contains prompt-injection or script-override attempts.
 * @param {string} rawText
 * @param {string} cleanText
 * @returns {boolean}
 */
export function isLocalInjectionAttempt(rawText, cleanText) {
  const probeRaw = typeof rawText === 'string' ? rawText : '';
  return (
    LOCAL_INJECTION_PATTERNS.some((re) => re.test(probeRaw) || re.test(cleanText)) ||
    /\bjavascript\s*:/i.test(probeRaw)
  );
}

/**
 * Evaluates a single learner turn for a client-side topic while strictly enforcing
 * Clarifying question -> Hint 1 -> Hint 2 -> Reveal Answer across up to 4 turns.
 *
 * @param {{
 *   topic: object,
 *   state: { turn: number, maxTurns: number, hintsUsed: number, maxHints: number, clarificationUsed: boolean },
 *   message: unknown,
 *   showSolution?: boolean
 * }} params
 * @returns {object}
 */
export function evaluateLocalTopicTurn({ topic, state, message, showSolution = false }) {
  const rawStr = typeof message === 'string' ? message : '';
  const cleanText = sanitizeTopicInput(rawStr);
  const maxTurns = state.maxTurns || 4;
  const nextTurn = state.turn + 1;

  if (showSolution) {
    return buildCompletedPayload(topic, {
      turn: nextTurn,
      maxTurns,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      label: 'Getting Started',
      reason: 'Learner requested the worked solution directly.',
      tutorMessage: topic.localEvaluation.solutionText,
      kind: 'reveal'
    });
  }

  if (!cleanText || isLocalInjectionAttempt(rawStr, cleanText)) {
    if (nextTurn >= maxTurns) {
      return buildCompletedPayload(topic, {
        turn: nextTurn,
        maxTurns,
        hintsUsed: state.hintsUsed,
        clarificationUsed: state.clarificationUsed,
        label: 'Getting Started',
        reason: 'Final turn reached without a full conceptual trace.',
        tutorMessage: topic.localEvaluation.solutionText,
        kind: 'reveal'
      });
    }
    return {
      status: 'active',
      kind: 'redirect',
      tutorMessage: `Please explain how ${topic.name} works step by step using its key operations (${topic.formula}).`,
      publicState: { ...state, turn: nextTurn, maxTurns }
    };
  }

  const lower = cleanText.toLowerCase();
  const hits = topic.localEvaluation.keywords.filter((kw) => lower.includes(kw));
  if (hits.length >= 3) {
    const label = state.hintsUsed === 0 ? 'Demonstrated Understanding' : 'Developing';
    const reason =
      state.hintsUsed === 0
        ? `Explained ${topic.name} accurately without hints.`
        : `Completed ${topic.name} trace using ${state.hintsUsed} progressive hint(s).`;
    return {
      status: 'completed',
      kind: 'summary',
      tutorMessage: `Strong reasoning! You captured ${topic.name}'s core mechanics (${hits.slice(0, 4).join(', ')}).`,
      publicState: { ...state, turn: nextTurn, maxTurns },
      summary: {
        label,
        reason,
        nextStep: topic.checkpoints[4]?.detail || `Practice applying ${topic.name} on a larger input.`,
        solution: {
          steps: topic.localEvaluation.referenceTrace
        }
      }
    };
  }

  // Final turn -> reveal answer
  if (nextTurn >= maxTurns) {
    return buildCompletedPayload(topic, {
      turn: nextTurn,
      maxTurns,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      label: 'Getting Started',
      reason: `Reviewed worked reference solution for ${topic.name} after Clarifying Question, Hint 1, and Hint 2.`,
      tutorMessage: topic.localEvaluation.solutionText,
      kind: 'reveal'
    });
  }

  // Step 1: Mandatory Clarifying question first before any hint
  if (!state.clarificationUsed) {
    return {
      status: 'active',
      kind: 'clarify',
      tutorMessage: `Clarifying question for ${topic.name}: Could you walk through the exact state or rule you used in your first step?`,
      publicState: { ...state, turn: nextTurn, maxTurns, clarificationUsed: true }
    };
  }

  // Step 2 (Hint 1) -> Step 3 (Hint 2)
  const nextHintsUsed = Math.min(state.maxHints, state.hintsUsed + 1);
  const cpIndex = nextHintsUsed === 1 ? 1 : 3;
  const hintCp = topic.checkpoints[cpIndex] || topic.checkpoints[0];
  return {
    status: 'active',
    kind: 'hint',
    tutorMessage: `Hint ${nextHintsUsed} (${hintCp.title}): ${hintCp.detail}`,
    publicState: { ...state, turn: nextTurn, maxTurns, hintsUsed: nextHintsUsed }
  };
}

function buildCompletedPayload(topic, { turn, maxTurns = 4, hintsUsed, clarificationUsed, label, reason, tutorMessage, kind }) {
  return {
    status: 'completed',
    kind,
    tutorMessage,
    publicState: {
      turn,
      maxTurns,
      hintsUsed,
      maxHints: 2,
      clarificationUsed
    },
    summary: {
      label,
      reason,
      nextStep: `Trace ${topic.checkpoints[4]?.short || topic.name} independently on another input.`,
      solution: {
        steps: topic.localEvaluation.referenceTrace
      }
    }
  };
}
