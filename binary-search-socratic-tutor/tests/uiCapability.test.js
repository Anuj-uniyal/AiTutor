/**
 * Requirements: R5, R10, S6, S7
 * Unit tests for UI capability degradation (?lite=1, prefers-reduced-motion, saveData)
 * and reduced-motion trace visualiser behaviour.
 */
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { detectCapabilities } from '../public/js/capability.js';
import { mountTraceVisualizer, formatStepNarration } from '../public/js/traceVisualizer.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origNavigator = globalThis.navigator;

function setupDomStub({ search = '', reducedMotion = false, saveData = false, width = 1280 } = {}) {
  const classes = new Set();
  globalThis.window = {
    innerWidth: width,
    location: { search },
    matchMedia: (q) => ({
      matches: q.includes('reduce') ? reducedMotion : false
    })
  };
  globalThis.document = {
    documentElement: {
      classList: {
        add: (c) => classes.add(c),
        has: (c) => classes.has(c)
      }
    },
    createElement: () => ({
      getContext: () => null,
      classList: { add() {}, remove() {}, toggle() {} },
      setAttribute() {},
      append() {},
      addEventListener() {},
      textContent: ''
    })
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      connection: { saveData },
      hardwareConcurrency: 8
    }
  });
  return classes;
}

describe('ui/capability & traceVisualizer', () => {
  afterEach(() => {
    globalThis.window = origWindow;
    globalThis.document = origDocument;
    if (origNavigator !== undefined) {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: origNavigator });
    }
  });

  it('disables motion and WebGL and applies is-reduced-motion under prefers-reduced-motion', () => {
    const classes = setupDomStub({ reducedMotion: true });
    const caps = detectCapabilities();
    assert.equal(caps.prefersReducedMotion, true);
    assert.equal(caps.enableMotion, false);
    assert.equal(caps.enableWebGL, false);
    assert.equal(classes.has('is-reduced-motion'), true);
  });

  it('disables motion and WebGL and applies is-lite when ?lite=1 is passed', () => {
    const classes = setupDomStub({ search: '?lite=1' });
    const caps = detectCapabilities();
    assert.equal(caps.liteRequested, true);
    assert.equal(caps.enableMotion, false);
    assert.equal(caps.enableWebGL, false);
    assert.equal(classes.has('is-lite'), true);
  });

  it('keeps animated rail visualiser hidden when enableMotion is false (reduced-motion shows static table)', () => {
    const mountClasses = new Set();
    const mount = {
      textContent: 'stale',
      classList: {
        add: (c) => mountClasses.add(c),
        remove: (c) => mountClasses.delete(c)
      }
    };
    const cleanup = mountTraceVisualizer({
      mount,
      slabNodes: [],
      steps: [{ step: 1, low: 0, high: 8, mid: 4, value: 23, decision: 'discard_left', nextLow: 5, nextHigh: 8 }],
      enableMotion: false
    });
    assert.equal(mountClasses.has('hidden'), true);
    assert.equal(mount.textContent, '');
    cleanup();
  });

  it('formats accurate aria-live step narration for each reference trace step', () => {
    assert.equal(
      formatStepNarration({ step: 2, mid: 6, value: 38, decision: 'discard_right', nextHigh: 5 }),
      'Step 2: mid is index 6, value 38; 31 is smaller, so high becomes 5.'
    );
    assert.equal(
      formatStepNarration({ step: 3, mid: 5, value: 31, decision: 'found' }),
      'Step 3: mid is index 5, value 31; target found at index 5.'
    );
  });
});
