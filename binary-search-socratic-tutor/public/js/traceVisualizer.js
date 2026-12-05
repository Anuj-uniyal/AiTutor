/**
 * Requirements: R5, S7
 * Post-completion trace visualiser on the 3D array rail.
 * Invoked ONLY when summary.solution is present after completion.
 */

/**
 * Formats accessible step narration matching the reference trace.
 * @param {object} step
 * @returns {string}
 */
export function formatStepNarration(step) {
  if (step.decision === 'found') {
    return `Step ${step.step}: mid is index ${step.mid}, value ${step.value}; target found at index ${step.mid}.`;
  }
  if (step.decision === 'discard_left') {
    return `Step ${step.step}: mid is index ${step.mid}, value ${step.value}; 31 is greater, so low becomes ${step.nextLow}.`;
  }
  return `Step ${step.step}: mid is index ${step.mid}, value ${step.value}; 31 is smaller, so high becomes ${step.nextHigh}.`;
}

/**
 * Clears any trace classes/pointers from the 3D array rail slabs.
 * @param {Array<{ slab: HTMLElement, ptrSpan: HTMLElement }>} slabNodes
 */
export function clearRailTraceStates(slabNodes) {
  for (const { slab, ptrSpan } of slabNodes) {
    slab.classList.remove('viz-discarded', 'viz-active', 'viz-mid', 'viz-found');
    ptrSpan.textContent = '';
  }
}

/**
 * Mounts Play/Step/Reset trace playback controls onto the 3D rail (motion enabled)
 * or defers to the static worked-solution table under reduced-motion.
 *
 * @param {{
 *   mount: HTMLElement,
 *   slabNodes: Array<{ slab: HTMLElement, ptrSpan: HTMLElement }>,
 *   steps: Array<object>,
 *   enableMotion: boolean
 * }} params
 * @returns {() => void} cleanup function
 */
export function mountTraceVisualizer({ mount, slabNodes, steps, enableMotion }) {
  mount.textContent = '';
  if (!Array.isArray(steps) || steps.length === 0 || !enableMotion) {
    mount.classList.add('hidden');
    clearRailTraceStates(slabNodes);
    return () => {};
  }

  let idx = 0;
  let playTimer = null;

  const bar = document.createElement('div');
  bar.className = 'viz-bar';

  const label = document.createElement('strong');
  label.textContent = '3D Rail Trace Visualiser';

  const controls = document.createElement('div');
  controls.className = 'viz-controls';

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'btn btn-primary btn-pill btn-sm';
  playBtn.textContent = 'Play';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'btn btn-secondary btn-pill btn-sm';
  prevBtn.textContent = 'Prev';

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-secondary btn-pill btn-sm';
  nextBtn.textContent = 'Next';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn btn-secondary btn-pill btn-sm';
  resetBtn.textContent = 'Reset';

  controls.append(playBtn, prevBtn, nextBtn, resetBtn);
  bar.append(label, controls);

  const narration = document.createElement('p');
  narration.className = 'viz-narration';
  narration.setAttribute('aria-live', 'polite');

  function stopPlay() {
    if (playTimer !== null) {
      window.clearInterval(playTimer);
      playTimer = null;
    }
    playBtn.textContent = 'Play';
  }

  function applyStep() {
    const step = steps[idx];
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === steps.length - 1;

    slabNodes.forEach(({ slab, ptrSpan }, cellIdx) => {
      slab.classList.remove('viz-discarded', 'viz-active', 'viz-mid', 'viz-found');
      const inRange = cellIdx >= step.low && cellIdx <= step.high;
      slab.classList.add(inRange ? 'viz-active' : 'viz-discarded');

      if (cellIdx === step.mid) {
        slab.classList.add(step.decision === 'found' ? 'viz-found' : 'viz-mid');
      }

      const markers = [];
      if (cellIdx === step.low) markers.push('L');
      if (cellIdx === step.mid) markers.push('M');
      if (cellIdx === step.high) markers.push('H');
      ptrSpan.textContent = markers.join('/');
    });

    narration.textContent = formatStepNarration(step);
  }

  playBtn.addEventListener('click', () => {
    if (playTimer !== null) {
      stopPlay();
      return;
    }
    if (idx >= steps.length - 1) {
      idx = 0;
      applyStep();
    }
    playBtn.textContent = 'Pause';
    playTimer = window.setInterval(() => {
      if (idx >= steps.length - 1) {
        stopPlay();
        return;
      }
      idx += 1;
      applyStep();
    }, 1100);
  });

  prevBtn.addEventListener('click', () => {
    stopPlay();
    if (idx > 0) {
      idx -= 1;
      applyStep();
    }
  });

  nextBtn.addEventListener('click', () => {
    stopPlay();
    if (idx < steps.length - 1) {
      idx += 1;
      applyStep();
    }
  });

  resetBtn.addEventListener('click', () => {
    stopPlay();
    idx = 0;
    applyStep();
  });

  applyStep();
  mount.append(bar, narration);
  mount.classList.remove('hidden');

  return () => {
    stopPlay();
    clearRailTraceStates(slabNodes);
  };
}
