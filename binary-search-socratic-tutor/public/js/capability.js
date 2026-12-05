/**
 * Requirements: R10, S7
 * Runtime capability detection and graceful degradation ladder (?lite=1, WebGL, saveData, reduced-motion).
 */

/**
 * Checks whether WebGL or WebGL2 is available without leaving an orphaned context.
 * @returns {boolean}
 */
function probeWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'low-power' }) ||
      canvas.getContext('webgl', { powerPreference: 'low-power' });
    if (!gl) {
      return false;
    }
    const loseExt = gl.getExtension('WEBGL_lose_context');
    if (loseExt) {
      loseExt.loseContext();
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Evaluates device, network, and user-preference capabilities for progressive enhancement.
 * @returns {{
 *   prefersReducedMotion: boolean,
 *   liteRequested: boolean,
 *   saveData: boolean,
 *   lowPower: boolean,
 *   isMobile: boolean,
 *   hasWebGL: boolean,
 *   enableMotion: boolean,
 *   enableWebGL: boolean,
 *   dprCap: number,
 *   instanceCount: number
 * }}
 */
export function detectCapabilities() {
  const prefersReducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const liteRequested = new URLSearchParams(window.location.search).get('lite') === '1';
  const saveData = Boolean(navigator.connection && navigator.connection.saveData === true);
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4;
  const lowPower = cores <= 2;
  const isMobile =
    window.innerWidth < 768 ||
    Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  const enableMotion = !prefersReducedMotion && !liteRequested;
  const hasWebGL = enableMotion && !saveData && !lowPower ? probeWebGL() : false;
  const enableWebGL = enableMotion && !saveData && !lowPower && hasWebGL;

  if (prefersReducedMotion) {
    document.documentElement.classList.add('is-reduced-motion');
  }
  if (liteRequested) {
    document.documentElement.classList.add('is-lite');
  }

  return {
    prefersReducedMotion,
    liteRequested,
    saveData,
    lowPower,
    isMobile,
    hasWebGL,
    enableMotion,
    enableWebGL,
    dprCap: isMobile ? 1.5 : 2,
    instanceCount: isMobile ? 28 : 54
  };
}
