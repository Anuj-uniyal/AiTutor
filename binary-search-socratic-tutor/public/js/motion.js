/**
 * Requirements: R10, S7
 * Progressive GSAP choreography module (vendored ES module).
 * Respects reduced-motion and ?lite=1; never traps keyboard scrolling or hides content.
 */

let gsapInstance = null;

/**
 * Loads vendored GSAP lazily when motion is enabled.
 * @param {{ enableMotion: boolean }} caps
 * @returns {Promise<{ playIntro: () => void, animateCardIn: (el: HTMLElement) => void }>}
 */
export async function createMotionController(caps) {
  if (!caps.enableMotion) {
    return {
      playIntro() {},
      animateCardIn() {}
    };
  }

  try {
    const mod = await import('../vendor/gsap/index.js');
    gsapInstance = mod.gsap || mod.default;
  } catch {
    gsapInstance = null;
  }

  return {
    playIntro() {
      if (!gsapInstance) return;
      const targets = [
        '.hero-copy',
        '#problem-card',
        '.progress-card',
        '#tutor-panel'
      ].filter((sel) => document.querySelector(sel));

      gsapInstance.fromTo(
        targets,
        { y: 18, opacity: 0.01 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        }
      );

      const slabs = document.querySelectorAll('.slab-slot');
      if (slabs.length > 0) {
        gsapInstance.fromTo(
          slabs,
          { y: 14, opacity: 0.01 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.03,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          }
        );
      }
    },

    animateCardIn(el) {
      if (!gsapInstance || !el) return;
      gsapInstance.fromTo(
        el,
        { y: 14, scale: 0.97, opacity: 0.01 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.42,
          ease: 'back.out(1.2)',
          clearProps: 'transform,opacity'
        }
      );
    }
  };
}
