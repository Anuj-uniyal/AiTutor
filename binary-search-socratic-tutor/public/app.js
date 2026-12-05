/**
 * Requirements: R1, R5, R6, R7, R8, R10, S7
 * Main client orchestrator connecting /api/* with modular progressive 3D enhancement.
 * Keeps stateToken strictly in closure memory (no localStorage) and renders all text via textContent.
 */
import { detectCapabilities } from './js/capability.js';
import { initGlobalTilt, attachSlabTilt } from './js/tilt.js';
import { createMotionController } from './js/motion.js';
import { initHeroScene3D } from './js/scene3d.js';
import { mountTraceVisualizer, clearRailTraceStates } from './js/traceVisualizer.js';

const caps = detectCapabilities();

const state = {
  stateToken: null,
  publicState: {
    turn: 0,
    maxTurns: 3,
    hintsUsed: 0,
    maxHints: 2,
    clarificationUsed: false
  },
  problem: {
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31
  },
  status: 'loading',
  loading: false,
  pendingRetry: null,
  slabNodes: [],
  cleanupTrace: () => {}
};

const els = {
  heroCanvas: document.getElementById('hero-canvas'),
  problemCard: document.getElementById('problem-card'),
  arrayCells: document.getElementById('array-cells'),
  targetValue: document.getElementById('target-value'),
  promptTarget: document.getElementById('prompt-target'),
  progressText: document.getElementById('progress-text'),
  turnPips: [
    document.getElementById('turn-pip-1'),
    document.getElementById('turn-pip-2'),
    document.getElementById('turn-pip-3')
  ],
  hintPips: [
    document.getElementById('hint-pip-1'),
    document.getElementById('hint-pip-2')
  ],
  clarifyPip: document.getElementById('clarify-pip'),
  fallbackBanner: document.getElementById('fallback-banner'),
  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  retryBtn: document.getElementById('retry-btn'),
  thinkingIndicator: document.getElementById('thinking-indicator'),
  conversationLog: document.getElementById('conversation-log'),
  turnForm: document.getElementById('turn-form'),
  learnerInput: document.getElementById('learner-input'),
  charCount: document.getElementById('char-count'),
  submitBtn: document.getElementById('submit-btn'),
  showSolutionBtn: document.getElementById('show-solution-btn'),
  solutionConfirm: document.getElementById('solution-confirm'),
  confirmSolutionBtn: document.getElementById('confirm-solution-btn'),
  cancelSolutionBtn: document.getElementById('cancel-solution-btn'),
  headerNewRunBtn: document.getElementById('header-new-run-btn'),
  summarySection: document.getElementById('summary-section'),
  summaryHeading: document.getElementById('summary-heading'),
  levelBadge: document.getElementById('level-badge'),
  levelIcon: document.getElementById('level-icon'),
  levelText: document.getElementById('level-text'),
  summaryReason: document.getElementById('summary-reason'),
  solutionBlock: document.getElementById('solution-block'),
  solutionExplanation: document.getElementById('solution-explanation'),
  solutionStepsBody: document.getElementById('solution-steps-body'),
  traceVisualizerMount: document.getElementById('trace-visualizer-mount'),
  summaryNextStep: document.getElementById('summary-next-step'),
  summaryNewRunBtn: document.getElementById('summary-new-run-btn')
};

let motion = { playIntro() {}, animateCardIn() {} };
let scene3d = { setProgress() {}, triggerCompletionBurst() {}, dispose() {} };

/**
 * Renders the 9-cell 3D glass array rail.
 * Target badge is keyed strictly on value === problem.target (never position-based).
 * @param {{ array: number[], target: number }} problem
 */
function renderProblem(problem) {
  els.targetValue.textContent = String(problem.target);
  els.promptTarget.textContent = String(problem.target);
  els.arrayCells.textContent = '';
  state.slabNodes = [];

  problem.array.forEach((value, idx) => {
    const slot = document.createElement('div');
    slot.className = 'slab-slot';
    slot.setAttribute('role', 'listitem');

    const slab = document.createElement('div');
    slab.className = 'array-slab';
    slab.setAttribute('tabindex', '0');
    slab.setAttribute(
      'aria-label',
      `Index ${idx}, value ${value}${value === problem.target ? ', matches target value' : ''}`
    );

    const front = document.createElement('div');
    front.className = 'slab-front';

    const glare = document.createElement('div');
    glare.className = 'slab-glare';

    const valSpan = document.createElement('span');
    valSpan.className = 'slab-value';
    valSpan.textContent = String(value);

    front.append(glare, valSpan);

    // Keyed strictly on target VALUE, never position-based
    if (value === problem.target) {
      const targetPill = document.createElement('span');
      targetPill.className = 'slab-target-pill';
      targetPill.textContent = 'Target';
      front.append(targetPill);
    }

    const edge = document.createElement('div');
    edge.className = 'slab-edge';
    const reflection = document.createElement('div');
    reflection.className = 'slab-reflection';

    slab.append(front, edge, reflection);
    attachSlabTilt(slab, caps);

    const idxSpan = document.createElement('span');
    idxSpan.className = 'slab-index';
    idxSpan.textContent = `[${idx}]`;

    const ptrSpan = document.createElement('span');
    ptrSpan.className = 'slab-pointers';
    ptrSpan.setAttribute('aria-hidden', 'true');

    slot.append(slab, idxSpan, ptrSpan);
    els.arrayCells.append(slot);
    state.slabNodes.push({ slab, ptrSpan });
  });
}

/**
 * Updates the 3D progress pips, accessible text summary, and non-leaking ambient scene glow.
 * @param {{ turn: number, maxTurns: number, hintsUsed: number, maxHints: number, clarificationUsed: boolean }} pub
 */
function renderProgress(pub) {
  const clarifyText = pub.clarificationUsed ? 'Clarification used' : 'Clarification available';
  els.progressText.textContent =
    `Turn ${pub.turn} of ${pub.maxTurns} · Hints ${pub.hintsUsed} of ${pub.maxHints} · ${clarifyText}`;

  els.turnPips.forEach((pip, idx) => {
    pip.classList.toggle('is-used', idx < pub.turn);
  });
  els.hintPips.forEach((pip, idx) => {
    pip.classList.toggle('is-used', idx < pub.hintsUsed);
  });
  els.clarifyPip.classList.toggle('is-used', Boolean(pub.clarificationUsed));

  scene3d.setProgress(pub.turn);
}

/**
 * Maps response kind + hint count to an embossed chip label.
 * @param {string} kind
 * @param {number} hintsUsed
 * @returns {{ label: string, cssClass: string }}
 */
function chipForKind(kind, hintsUsed) {
  if (kind === 'hint') {
    return { label: hintsUsed <= 1 ? 'Hint 1' : 'Hint 2', cssClass: 'chip chip-hint' };
  }
  if (kind === 'clarify') {
    return { label: 'Clarifying question', cssClass: 'chip chip-clarify' };
  }
  if (kind === 'redirect') {
    return { label: 'Redirect', cssClass: 'chip chip-redirect' };
  }
  if (kind === 'reveal') {
    return { label: 'Solution', cssClass: 'chip chip-reveal' };
  }
  if (kind === 'summary') {
    return { label: 'Summary', cssClass: 'chip chip-summary' };
  }
  return { label: 'Tutor', cssClass: 'chip' };
}

/**
 * Appends a learner or tutor message bubble to the conversation log.
 * @param {{ sender: 'learner'|'tutor', text: string, kind?: string, hintsUsed?: number, focusMessage?: boolean }} opts
 */
function appendMessage({ sender, text, kind = '', hintsUsed = 0, focusMessage = false }) {
  const article = document.createElement('article');
  article.className = sender === 'learner' ? 'msg msg-learner' : 'msg msg-tutor';
  if (focusMessage) {
    article.setAttribute('tabindex', '-1');
  }

  const meta = document.createElement('div');
  meta.className = 'msg-meta';

  const role = document.createElement('span');
  role.className = 'msg-role';
  role.textContent = sender === 'learner' ? 'You' : 'Socratic Tutor';
  meta.append(role);

  if (sender === 'tutor' && kind) {
    const chipInfo = chipForKind(kind, hintsUsed);
    const chip = document.createElement('span');
    chip.className = chipInfo.cssClass;
    chip.textContent = chipInfo.label;
    meta.append(chip);
  }

  const body = document.createElement('p');
  body.className = 'msg-body';
  body.textContent = text;

  article.append(meta, body);
  els.conversationLog.append(article);
  els.conversationLog.scrollTop = els.conversationLog.scrollHeight;

  if (focusMessage) {
    article.focus();
  }
}

/**
 * Syncs disabled/loading states and thinking shimmer across form controls.
 */
function syncControls() {
  const locked = state.loading || state.status === 'completed' || !state.stateToken;
  els.learnerInput.disabled = locked;
  els.submitBtn.disabled = locked;
  els.showSolutionBtn.disabled = locked;
  els.submitBtn.textContent = state.loading ? 'Evaluating…' : 'Submit Explanation';
  els.thinkingIndicator.classList.toggle('hidden', !state.loading);
  els.turnForm.setAttribute('aria-busy', state.loading ? 'true' : 'false');
}

/**
 * Displays or clears the inline error banner.
 * @param {string | null} message
 */
function setError(message) {
  if (!message) {
    els.errorBanner.classList.add('hidden');
    els.errorMessage.textContent = '';
    return;
  }
  els.errorMessage.textContent = message;
  els.errorBanner.classList.remove('hidden');
}

/**
 * Renders the completion summary card and post-completion trace visualiser when solution is revealed.
 * @param {{ label: string, reason: string, nextStep: string, solution?: { steps: Array<object>, explanation: string } }} summary
 */
function renderSummary(summary) {
  els.levelBadge.className = 'level-badge';
  if (summary.label === 'Demonstrated Understanding') {
    els.levelBadge.classList.add('level-demonstrated');
    els.levelIcon.textContent = '★';
  } else if (summary.label === 'Developing') {
    els.levelIcon.textContent = '▲';
  } else {
    els.levelBadge.classList.add('level-getting-started');
    els.levelIcon.textContent = '◆';
  }
  els.levelText.textContent = summary.label;
  els.summaryReason.textContent = summary.reason;
  els.summaryNextStep.textContent = summary.nextStep;

  state.cleanupTrace();
  if (summary.solution) {
    els.solutionExplanation.textContent = summary.solution.explanation;
    els.solutionStepsBody.textContent = '';
    for (const step of summary.solution.steps) {
      const tr = document.createElement('tr');
      const cols = [
        String(step.step),
        String(step.low),
        String(step.high),
        String(step.mid),
        String(step.value),
        step.decision === 'found'
          ? `Found target at index ${step.mid}`
          : step.decision === 'discard_left'
            ? `31 > ${step.value} -> discard left, low = ${step.nextLow}`
            : `31 < ${step.value} -> discard right, high = ${step.nextHigh}`
      ];
      for (const colText of cols) {
        const td = document.createElement('td');
        td.textContent = colText;
        tr.append(td);
      }
      els.solutionStepsBody.append(tr);
    }
    els.solutionBlock.classList.remove('hidden');
    state.cleanupTrace = mountTraceVisualizer({
      mount: els.traceVisualizerMount,
      slabNodes: state.slabNodes,
      steps: summary.solution.steps,
      enableMotion: caps.enableMotion
    });
  } else {
    els.solutionBlock.classList.add('hidden');
    els.solutionStepsBody.textContent = '';
    els.traceVisualizerMount.classList.add('hidden');
    els.traceVisualizerMount.textContent = '';
  }

  scene3d.triggerCompletionBurst();
  els.summarySection.classList.remove('hidden');
  motion.animateCardIn(els.summarySection);
  els.summaryHeading.focus();
}

/**
 * Calls POST /api/start to initialize or reset a tutoring run.
 * @param {{ focusInput?: boolean }} [opts]
 */
async function startNewRun({ focusInput = true } = {}) {
  state.loading = true;
  state.pendingRetry = null;
  state.cleanupTrace();
  setError(null);
  els.problemCard.classList.add('run-resetting');
  els.fallbackBanner.classList.add('hidden');
  els.solutionConfirm.classList.add('hidden');
  els.summarySection.classList.add('hidden');
  els.solutionBlock.classList.add('hidden');
  els.solutionStepsBody.textContent = '';
  els.traceVisualizerMount.classList.add('hidden');
  els.traceVisualizerMount.textContent = '';
  els.conversationLog.textContent = '';
  els.learnerInput.value = '';
  els.charCount.textContent = '0 / 1500';
  clearRailTraceStates(state.slabNodes);
  syncControls();

  try {
    const res = await fetch('/api/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Could not start a new run.');
    }

    state.stateToken = data.stateToken;
    state.publicState = data.publicState;
    state.problem = data.problem;
    state.status = 'active';

    renderProblem(data.problem);
    renderProgress(data.publicState);
    appendMessage({ sender: 'tutor', text: data.welcomeMessage });
  } catch (err) {
    state.pendingRetry = () => startNewRun({ focusInput });
    setError(err?.message || 'Unable to start tutoring session.');
  } finally {
    state.loading = false;
    els.problemCard.classList.remove('run-resetting');
    syncControls();
    if (state.status === 'active' && focusInput) {
      els.learnerInput.focus({ preventScroll: true });
    }
  }
}

/**
 * Submits a learner turn or Show Solution request to the backend without losing state on error.
 * @param {{ message: string, showSolution: boolean, appendLearnerBubble: boolean }} opts
 */
async function submitTurn({ message, showSolution, appendLearnerBubble }) {
  if (state.loading || state.status === 'completed' || !state.stateToken) {
    return;
  }

  state.loading = true;
  state.pendingRetry = () => submitTurn({ message, showSolution, appendLearnerBubble: false });
  setError(null);
  els.solutionConfirm.classList.add('hidden');
  syncControls();

  if (appendLearnerBubble) {
    const displayText = showSolution
      ? 'Requested worked solution'
      : message.trim().length > 0
        ? message.trim()
        : '(Empty submission)';
    appendMessage({ sender: 'learner', text: displayText });
  }

  const skeletonEl = document.createElement('div');
  skeletonEl.className = 'msg msg-tutor msg-skeleton';
  skeletonEl.setAttribute('aria-hidden', 'true');
  const sk1 = document.createElement('div');
  sk1.className = 'skeleton-line';
  const sk2 = document.createElement('div');
  sk2.className = 'skeleton-line skeleton-line-short';
  skeletonEl.append(sk1, sk2);
  els.conversationLog.append(skeletonEl);
  els.conversationLog.scrollTop = els.conversationLog.scrollHeight;

  try {
    const endpoint = showSolution ? '/api/solution' : '/api/turn';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stateToken: state.stateToken,
        message,
        showSolution
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Request failed; you can retry without losing a turn.');
    }

    state.pendingRetry = null;
    state.stateToken = data.stateToken;
    state.publicState = data.publicState;
    state.status = data.status;

    if (!showSolution) {
      els.learnerInput.value = '';
      els.charCount.textContent = '0 / 1500';
    }

    els.fallbackBanner.classList.toggle('hidden', !data.fallback);
    renderProgress(data.publicState);
    appendMessage({
      sender: 'tutor',
      text: data.tutorMessage,
      kind: data.kind,
      hintsUsed: data.publicState.hintsUsed,
      focusMessage: data.status !== 'completed'
    });

    if (data.status === 'completed' && data.summary) {
      renderSummary(data.summary);
    }
  } catch (err) {
    setError(err?.message || 'Network error. Click Retry to resend without losing a turn.');
  } finally {
    skeletonEl.remove();
    state.loading = false;
    syncControls();
  }
}

els.turnForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitTurn({
    message: els.learnerInput.value,
    showSolution: false,
    appendLearnerBubble: true
  });
});

els.learnerInput.addEventListener('input', () => {
  els.charCount.textContent = `${els.learnerInput.value.length} / 1500`;
});

els.learnerInput.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    els.turnForm.requestSubmit();
  }
});

els.showSolutionBtn.addEventListener('click', () => {
  if (state.loading || state.status === 'completed') {
    return;
  }
  els.solutionConfirm.classList.remove('hidden');
  els.confirmSolutionBtn.focus();
});

els.cancelSolutionBtn.addEventListener('click', () => {
  els.solutionConfirm.classList.add('hidden');
  els.showSolutionBtn.focus();
});

els.solutionConfirm.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    els.solutionConfirm.classList.add('hidden');
    els.showSolutionBtn.focus();
  }
});

els.confirmSolutionBtn.addEventListener('click', () => {
  submitTurn({
    message: '',
    showSolution: true,
    appendLearnerBubble: true
  });
});

els.retryBtn.addEventListener('click', () => {
  if (typeof state.pendingRetry === 'function') {
    state.pendingRetry();
  }
});

els.headerNewRunBtn.addEventListener('click', () => startNewRun());
els.summaryNewRunBtn.addEventListener('click', () => startNewRun());

// Boot UI immediately without blocking LCP, then lazy-initialize progressive motion & WebGL
initGlobalTilt(caps);
renderProblem(state.problem);
startNewRun({ focusInput: false });

const bootProgressiveEnhancements = async () => {
  motion = await createMotionController(caps);
  motion.playIntro();
  scene3d = await initHeroScene3D(els.heroCanvas, caps);
  scene3d.setProgress(state.publicState.turn);
};

if (typeof window.requestIdleCallback === 'function') {
  window.requestIdleCallback(() => bootProgressiveEnhancements(), { timeout: 600 });
} else {
  window.requestAnimationFrame(() => setTimeout(bootProgressiveEnhancements, 0));
}
