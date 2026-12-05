/**
 * Requirements: S7
 * Lightweight decorative Three.js WebGL hero backdrop (InstancedMesh <= 60 glass slabs).
 * Strictly decorative (aria-hidden) and non-leaking: never encodes index, trace, or correctness.
 */

/**
 * Lazily boots the decorative Three.js glass-slab field after first paint.
 * Automatically pauses when hidden/offscreen and falls back silently to CSS 3D on any error.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {{ enableWebGL: boolean, dprCap: number, instanceCount: number, isMobile: boolean }} caps
 * @returns {Promise<{ setProgress: (turnsUsed: number) => void, triggerCompletionBurst: () => void, dispose: () => void }>}
 */
export async function initHeroScene3D(canvas, caps) {
  const noop = {
    setProgress() {},
    triggerCompletionBurst() {},
    dispose() {}
  };

  if (!caps.enableWebGL || !canvas) {
    return noop;
  }

  let THREE;
  try {
    THREE = await import('../vendor/three/three.module.min.js');
  } catch {
    return noop;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !caps.isMobile,
      powerPreference: 'low-power'
    });
  } catch {
    return noop;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100);
  camera.position.set(0, 0, 14);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, caps.dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  // Soft HDR-free aurora lighting
  const hemiLight = new THREE.HemisphereLight(0xc4b5fd, 0x06070d, 1.2);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
  keyLight.position.set(6, 8, 10);
  scene.add(keyLight);

  const accentLight = new THREE.PointLight(0x22d3ee, 1.9, 36);
  accentLight.position.set(-4, 2, 7);
  scene.add(accentLight);

  const violetLight = new THREE.PointLight(0xa855f7, 1.6, 36);
  violetLight.position.set(5, -2, 6);
  scene.add(violetLight);

  const count = Math.min(60, Math.max(12, caps.instanceCount));
  const geometry = new THREE.BoxGeometry(1.15, 0.72, 0.22);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xc4b5fd,
    roughness: 0.14,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.36
  });

  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const instances = [];

  for (let i = 0; i < count; i += 1) {
    const spreadX = (Math.random() - 0.5) * 22;
    const spreadY = (Math.random() - 0.5) * 13;
    const spreadZ = -2 - Math.random() * 10;
    instances.push({
      x: spreadX,
      y: spreadY,
      z: spreadZ,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      speed: 0.18 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      scale: 0.65 + Math.random() * 0.65
    });
  }
  scene.add(mesh);
  canvas.classList.remove('hidden');

  let pointerX = 0;
  let pointerY = 0;
  let targetGlow = 1.8;
  let burstEnergy = 0;
  let rafId = null;
  let isVisible = !document.hidden;
  let isInViewport = true;
  let disposed = false;

  const onPointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 1.4;
    pointerY = (0.5 - e.clientY / Math.max(window.innerHeight, 1)) * 1.0;
  };
  if (!caps.isMobile) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  const onResize = () => {
    if (disposed) return;
    camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, caps.dprCap));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };
  window.addEventListener('resize', onResize);

  const startLoop = () => {
    if (rafId !== null || disposed || !isVisible || !isInViewport) return;
    const tick = (nowMs) => {
      if (disposed || !isVisible || !isInViewport) {
        rafId = null;
        return;
      }
      const t = nowMs * 0.001;
      burstEnergy *= 0.95;
      accentLight.intensity += (targetGlow + burstEnergy * 2.5 - accentLight.intensity) * 0.08;

      camera.position.x += (pointerX - camera.position.x) * 0.04;
      camera.position.y += (pointerY - camera.position.y) * 0.04;
      camera.lookAt(0, 0, -4);

      for (let i = 0; i < count; i += 1) {
        const item = instances[i];
        const drift = Math.sin(t * item.speed + item.phase) * 0.35;
        dummy.position.set(item.x, item.y + drift, item.z + burstEnergy * 0.9);
        dummy.rotation.set(item.rx + t * 0.12 * item.speed, item.ry + t * 0.16 * item.speed, 0);
        dummy.scale.setScalar(item.scale + burstEnergy * 0.1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
  };

  const stopLoop = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const onVisibilityChange = () => {
    isVisible = !document.hidden;
    if (isVisible && isInViewport) {
      startLoop();
    } else {
      stopLoop();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  let observer = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver((entries) => {
      isInViewport = entries.some((entry) => entry.isIntersecting);
      if (isVisible && isInViewport) {
        startLoop();
      } else {
        stopLoop();
      }
    });
    observer.observe(canvas);
  }

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stopLoop();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    if (observer) observer.disconnect();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    canvas.classList.add('hidden');
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    dispose();
  });

  startLoop();

  return {
    // Non-leaking progress glow only (turn count 0..3)
    setProgress(turnsUsed) {
      targetGlow = 1.8 + Math.min(3, Math.max(0, Number(turnsUsed) || 0)) * 0.45;
    },
    triggerCompletionBurst() {
      burstEnergy = 1.0;
    },
    dispose
  };
}
