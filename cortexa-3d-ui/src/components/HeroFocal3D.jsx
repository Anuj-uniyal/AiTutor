import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';

const _pointerTarget = new THREE.Vector2(0, 0);

/**
 * Full-width ambient Three.js wireframe terrain wave and soft geometric satellites
 * providing subtle 3D depth behind the Overview page.
 */
function AmbientHeroField() {
  const waveRef = useRef(null);
  const shardGroupRef = useRef(null);

  const initialWaveY = useMemo(() => {
    const geo = new THREE.PlaneGeometry(24, 12, 32, 16);
    return Float32Array.from(geo.attributes.position.array);
  }, []);

  const satellites = useMemo(
    () => [
      { pos: [-5.6, 2.3, -4.5], scale: 0.28, color: '#7c3aed' },
      { pos: [-1.4, 2.6, -4.8], scale: 0.22, color: '#0891b2' },
      { pos: [5.4, 2.5, -4.2], scale: 0.24, color: '#4f46e5' },
      { pos: [5.8, -1.8, -4.6], scale: 0.26, color: '#d97706' }
    ],
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    _pointerTarget.set(state.pointer.x * 0.4, state.pointer.y * 0.25);

    if (waveRef.current) {
      const posAttr = waveRef.current.geometry.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < arr.length; i += 3) {
        const x = initialWaveY[i];
        const y = initialWaveY[i + 1];
        arr[i + 2] =
          Math.sin(x * 0.42 + t * 0.85) * 0.24 + Math.cos(y * 0.52 + t * 0.65) * 0.2;
      }
      posAttr.needsUpdate = true;
      waveRef.current.rotation.z = _pointerTarget.x * 0.035;
    }

    if (shardGroupRef.current) {
      shardGroupRef.current.rotation.y +=
        (_pointerTarget.x * 0.12 - shardGroupRef.current.rotation.y) * 0.04;
      shardGroupRef.current.children.forEach((child, idx) => {
        child.rotation.x += dt * (0.2 + idx * 0.04);
        child.rotation.y += dt * (0.25 + idx * 0.03);
      });
    }
  });

  return (
    <group>
      <mesh ref={waveRef} position={[0, -2.9, -5.8]} rotation={[-Math.PI * 0.36, 0, 0]}>
        <planeGeometry args={[24, 12, 32, 16]} />
        <meshBasicMaterial color="#8b5cf6" wireframe transparent opacity={0.11} />
      </mesh>

      <mesh position={[0, 3.3, -6.8]} rotation={[Math.PI * 0.42, 0.08, 0]}>
        <torusGeometry args={[6.5, 0.014, 8, 96]} />
        <meshBasicMaterial color="#d97706" transparent opacity={0.18} />
      </mesh>

      <group ref={shardGroupRef}>
        {satellites.map((sat, idx) => (
          <mesh key={idx} position={sat.pos} scale={sat.scale}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={sat.color}
              roughness={0.3}
              metalness={0.3}
              wireframe={idx % 2 === 1}
              transparent
              opacity={0.32}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * Interactive 3D Crystalline Core positioned cleanly inside the right Hero showcase slot.
 */
function CrystallineFocalMesh() {
  const groupRef = useRef(null);
  const coreRef = useRef(null);
  const outerRingRef = useRef(null);
  const innerRingRef = useRef(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const isNarrow = state.viewport.width < 8.8;
    if (groupRef.current) {
      groupRef.current.visible = !isNarrow;
      groupRef.current.position.x = 2.65;
      groupRef.current.position.y = 0.72;
      groupRef.current.position.z = 0;
      groupRef.current.scale.setScalar(0.92);
    }

    _pointerTarget.set(state.pointer.x * 0.35, state.pointer.y * 0.25);

    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 0.4;
      coreRef.current.rotation.x += (_pointerTarget.y - coreRef.current.rotation.x) * 0.06;
      coreRef.current.rotation.z += (_pointerTarget.x - coreRef.current.rotation.z) * 0.04;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += dt * 0.24;
      outerRingRef.current.rotation.x = Math.PI * 0.36 + _pointerTarget.y * 0.22;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= dt * 0.34;
      innerRingRef.current.rotation.y = _pointerTarget.x * 0.3;
    }
  });

  return (
    <group ref={groupRef} position={[2.65, 0.72, 0]} scale={0.92}>
      <Float speed={1.5} rotationIntensity={0.18} floatIntensity={0.32}>
        <mesh ref={coreRef}>
          <octahedronGeometry args={[1.45, 0]} />
          <meshPhysicalMaterial
            color="#6366f1"
            emissive="#4f46e5"
            emissiveIntensity={0.28}
            roughness={0.14}
            metalness={0.44}
            clearcoat={1}
          />
        </mesh>
        <mesh scale={1.08} rotation={[0.4, 0.2, 0]}>
          <octahedronGeometry args={[1.48, 0]} />
          <meshBasicMaterial color="#d97706" wireframe transparent opacity={0.46} />
        </mesh>
      </Float>

      <mesh ref={outerRingRef} rotation={[Math.PI * 0.36, 0.2, 0]}>
        <torusGeometry args={[2.35, 0.036, 16, 84]} />
        <meshBasicMaterial color="#7c3aed" transparent opacity={0.78} />
      </mesh>

      <mesh ref={innerRingRef} rotation={[-Math.PI * 0.28, -0.3, 0]}>
        <torusGeometry args={[1.92, 0.028, 16, 76]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

/**
 * Full-bleed Overview Three.js background canvas.
 */
export default function HeroFocal3D() {
  const hostRef = useRef(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={hostRef} className="h-full w-full">
      <CanvasErrorBoundary>
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center">
              <span className="font-mono text-xs uppercase tracking-widest text-violet-700">
                Initializing 3D Core…
              </span>
            </div>
          }
        >
          <Canvas
            dpr={[1, 2]}
            frameloop={inView ? 'always' : 'demand'}
            camera={{ position: [0, 0.2, 7.6], fov: 44 }}
            gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
            aria-label="CORTEXA 3D wave lattice and crystalline algorithm core"
          >
            <ambientLight intensity={0.92} />
            <hemisphereLight args={['#ffffff', '#e9d5ff', 1.15]} />
            <directionalLight position={[5, 6, 6]} intensity={1.45} color="#ffffff" />
            <pointLight position={[-5, -2, 4]} intensity={1.4} color="#f59e0b" />
            <pointLight position={[4, 3, 3]} intensity={1.4} color="#7c3aed" />

            <Sparkles count={44} scale={[16, 8, 6]} size={1.8} speed={0.22} opacity={0.42} color="#7c3aed" />
            <AmbientHeroField />
            <CrystallineFocalMesh />
          </Canvas>
        </Suspense>
      </CanvasErrorBoundary>
    </div>
  );
}
