import React, { useEffect, useRef, useState } from 'react';

/**
 * Zentry-inspired 3D perspective tilt card for light studio bands.
 * Automatically disables pointer tilt/glare on touch viewports and prefers-reduced-motion.
 */
export default function BentoTiltCard({ children, className = '' }) {
  const cardRef = useRef(null);
  const [transformStyle, setTransformStyle] = useState('');
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, active: false });
  const [allowTilt, setAllowTilt] = useState(false);

  useEffect(() => {
    const isReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    setAllowTilt(!isReduced && !isTouch);
  }, []);

  const handleMouseMove = (e) => {
    if (!allowTilt || !cardRef.current) return;
    const { left, top, width, height } = cardRef.current.getBoundingClientRect();
    const rx = (e.clientX - left) / width;
    const ry = (e.clientY - top) / height;
    const tiltX = (ry - 0.5) * -8;
    const tiltY = (rx - 0.5) * 8;
    setTransformStyle(
      `perspective(900px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale3d(1.012, 1.012, 1.012)`
    );
    setGlarePos({ x: rx * 100, y: ry * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTransformStyle('');
    setGlarePos((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={allowTilt && transformStyle ? { transform: transformStyle } : undefined}
      className={`bento-card-cap relative overflow-hidden rounded-3xl p-6 transition-transform duration-300 ease-out ${className}`}
    >
      {allowTilt && glarePos.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45 transition-opacity"
          style={{
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(16, 185, 129, 0.16), rgba(14, 165, 233, 0.14) 40%, transparent 65%)`
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
