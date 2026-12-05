/**
 * Requirements: R10, S7
 * Pointer parallax, magnetic pill hover, 3D slab tilt (<=8 deg), and optional safe gyro tilt.
 */

/**
 * Initializes global pointer parallax, magnetic buttons, and optional mobile gyro orientation.
 * @param {{ enableMotion: boolean, isMobile: boolean }} caps
 */
export function initGlobalTilt(caps) {
  if (!caps.enableMotion) {
    return;
  }

  let rafPending = false;
  let normX = 0;
  let normY = 0;

  if (!caps.isMobile) {
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') {
          return;
        }
        normX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
        normY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
        if (!rafPending) {
          rafPending = true;
          window.requestAnimationFrame(() => {
            rafPending = false;
            document.documentElement.style.setProperty('--px', normX.toFixed(3));
            document.documentElement.style.setProperty('--py', normY.toFixed(3));
          });
        }
      },
      { passive: true }
    );
  } else if (
    typeof window.DeviceOrientationEvent !== 'undefined' &&
    typeof window.DeviceOrientationEvent.requestPermission !== 'function'
  ) {
    // Passive gyro parallax only when browser does not require an iOS permission prompt
    window.addEventListener(
      'deviceorientation',
      (event) => {
        if (typeof event.gamma !== 'number' || typeof event.beta !== 'number') {
          return;
        }
        const gx = Math.max(-1, Math.min(1, event.gamma / 30));
        const gy = Math.max(-1, Math.min(1, (event.beta - 35) / 30));
        document.documentElement.style.setProperty('--px', gx.toFixed(3));
        document.documentElement.style.setProperty('--py', gy.toFixed(3));
      },
      { passive: true }
    );
  }

  for (const btn of document.querySelectorAll('.magnetic-btn')) {
    btn.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || btn.disabled) return;
      const rect = btn.getBoundingClientRect();
      const dx = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
      const dy = ((event.clientY - rect.top) / rect.height - 0.5) * 8;
      btn.style.setProperty('--mag-x', `${Math.max(-6, Math.min(6, dx)).toFixed(2)}px`);
      btn.style.setProperty('--mag-y', `${Math.max(-6, Math.min(6, dy)).toFixed(2)}px`);
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.setProperty('--mag-x', '0px');
      btn.style.setProperty('--mag-y', '0px');
    });
  }
}

/**
 * Attaches pointer tilt (max 8 deg) and specular glare tracking to an array slab element.
 * @param {HTMLElement} slab
 * @param {{ enableMotion: boolean, isMobile: boolean }} caps
 */
export function attachSlabTilt(slab, caps) {
  if (!caps.enableMotion || caps.isMobile) {
    return;
  }

  slab.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') {
      return;
    }
    const rect = slab.getBoundingClientRect();
    const px = (event.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (event.clientY - rect.top) / Math.max(rect.height, 1);
    const rotY = (px - 0.5) * 16;
    const rotX = (0.5 - py) * 16;
    slab.style.setProperty('--tilt-x', `${Math.max(-8, Math.min(8, rotX)).toFixed(2)}deg`);
    slab.style.setProperty('--tilt-y', `${Math.max(-8, Math.min(8, rotY)).toFixed(2)}deg`);
    slab.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
    slab.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
  });

  slab.addEventListener('pointerleave', () => {
    slab.style.setProperty('--tilt-x', '0deg');
    slab.style.setProperty('--tilt-y', '0deg');
  });
}
