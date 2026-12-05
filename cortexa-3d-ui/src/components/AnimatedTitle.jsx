import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Zentry-inspired staggered 3D word-reveal headline with automatic ScrollTrigger cleanup.
 */
export default function AnimatedTitle({ lines, className = '' }) {
  const containerRef = useRef(null);

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
      const words = containerRef.current?.querySelectorAll('.animated-word');
      if (!words || words.length === 0) return;

      gsap.fromTo(
        words,
        {
          opacity: 0,
          y: 28,
          rotateX: -35
        },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          duration: 0.7,
          stagger: 0.045,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top 85%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    },
    { scope: containerRef }
  );

  return (
    <div ref={containerRef} className={`[perspective:900px] ${className}`}>
      {lines.map((line, lineIdx) => (
        <div key={lineIdx} className="flex flex-wrap justify-center gap-x-3 gap-y-1">
          {line.split(' ').map((word, wordIdx) => (
            <span key={`${lineIdx}-${wordIdx}`} className="animated-word">
              {word}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
