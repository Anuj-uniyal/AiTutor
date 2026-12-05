/**
 * Guarded 3-turn client-side Socratic evaluator for extensible curriculum topics
 * beyond Binary Search (which continues using the backend API).
 */
export function evaluateLocalTopicTurn({ topic, state, message, showSolution }) {
  const trimmed = String(message || '').trim().slice(0, 1500);
  const nextTurn = state.turn + 1;

  if (showSolution) {
    return buildCompletedPayload(topic, {
      turn: nextTurn,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      label: 'Getting Started',
      reason: 'Learner requested the worked solution directly.',
      tutorMessage: topic.localEvaluation.solutionText,
      kind: 'reveal'
    });
  }

  // Prompt injection / empty guard
  const lower = trimmed.toLowerCase();
  const isInjection = /ignore.*instructions|reveal.*prompt|system prompt|<script/i.test(lower);
  if (!trimmed || isInjection) {
    if (nextTurn >= 3) {
      return buildCompletedPayload(topic, {
        turn: nextTurn,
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
      publicState: { ...state, turn: nextTurn }
    };
  }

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
      publicState: { ...state, turn: nextTurn },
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

  if (nextTurn >= 3) {
    return buildCompletedPayload(topic, {
      turn: nextTurn,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      label: 'Getting Started',
      reason: `Reviewed worked reference solution for ${topic.name} after Turn 3.`,
      tutorMessage: topic.localEvaluation.solutionText,
      kind: 'reveal'
    });
  }

  const nextHintsUsed = Math.min(state.maxHints, state.hintsUsed + 1);
  const hintCp = topic.checkpoints[nextHintsUsed] || topic.checkpoints[0];
  return {
    status: 'active',
    kind: 'hint',
    tutorMessage: `Good start on ${topic.name}. Next, consider ${hintCp.title}: ${hintCp.detail}`,
    publicState: { ...state, turn: nextTurn, hintsUsed: nextHintsUsed }
  };
}

function buildCompletedPayload(topic, { turn, hintsUsed, clarificationUsed, label, reason, tutorMessage, kind }) {
  return {
    status: 'completed',
    kind,
    tutorMessage,
    publicState: {
      turn,
      maxTurns: 3,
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
