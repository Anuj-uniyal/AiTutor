import React, { useMemo, useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, RoundedBox, Float, Sparkles, Line } from '@react-three/drei';
import { useSpring, animated } from '@react-spring/three';
import { DEFAULT_CAMERA } from '../data/topics';

// Pre-allocated vectors for CameraRig useFrame (zero per-frame heap allocations)
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

const textureCache = new Map();

function getLightSlabTexture({ title, subtitle, badge, selected = false, mid = false, found = false }) {
  const key = `big-lslab|${title}|${subtitle}|${badge}|${selected}|${mid}|${found}`;
  if (textureCache.has(key)) {
    return textureCache.get(key);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = found ? '#ecfdf5' : mid || selected ? '#eef2ff' : '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = found ? '#059669' : mid || selected ? '#4f46e5' : '#94a3b8';
  ctx.lineWidth = found || mid || selected ? 10 : 6;
  ctx.strokeRect(8, 8, 240, 240);

  if (badge) {
    ctx.fillStyle = found ? '#059669' : '#4f46e5';
    ctx.fillRect(40, 20, 176, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, 128, 38);
  }

  ctx.fillStyle = found ? '#064e3b' : '#0f172a';
  ctx.font = '800 88px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(title), 128, 130);

  if (subtitle) {
    ctx.fillStyle = '#475569';
    ctx.font = '700 26px ui-monospace, Menlo, monospace';
    ctx.fillText(String(subtitle), 128, 210);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

function getLightConceptTexture(code, label, selected) {
  const key = `big-lcp|${code}|${label}|${selected}`;
  if (textureCache.has(key)) {
    return textureCache.get(key);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = selected ? '#eef2ff' : '#ffffff';
  ctx.fillRect(0, 0, 320, 192);

  ctx.strokeStyle = selected ? '#4f46e5' : '#818cf8';
  ctx.lineWidth = selected ? 9 : 6;
  ctx.strokeRect(8, 8, 304, 176);

  ctx.fillStyle = '#4f46e5';
  ctx.font = '800 28px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 160, 56);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 32px Futura, system-ui, -apple-system, sans-serif';
  ctx.fillText(label, 160, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

function CameraRig({ focusGoal, resetSignal }) {
  const controlsRef = useRef(null);
  const { camera, size } = useThree();
  const isTransitioning = useRef(false);

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const nextFov = aspect < 0.9 ? 60 : aspect < 1.15 ? 50 : 46;
    if (camera.fov !== nextFov) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  useEffect(() => {
    isTransitioning.current = true;
  }, [focusGoal, resetSignal]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || !isTransitioning.current) {
      return;
    }

    const pos = focusGoal?.position || DEFAULT_CAMERA.position;
    const tgt = focusGoal?.target || DEFAULT_CAMERA.target;

    _camGoal.set(pos[0], pos[1], pos[2]);
    _targetGoal.set(tgt[0], tgt[1], tgt[2]);

    const step = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
    camera.position.lerp(_camGoal, step);
    controls.target.lerp(_targetGoal, step);
    controls.update();

    if (
      camera.position.distanceToSquared(_camGoal) < 0.0008 &&
      controls.target.distanceToSquared(_targetGoal) < 0.0008
    ) {
      camera.position.copy(_camGoal);
      controls.target.copy(_targetGoal);
      controls.update();
      isTransitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      enableZoom={false}
      minDistance={3.2}
      maxDistance={14}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.56}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
}

function ArraySlab({ node, isSelected, traceState, onSelect }) {
  const [hovered, setHovered] = useState(false);

  const isDiscarded = traceState === 'discarded';
  const isMid = traceState === 'mid';
  const isFound = traceState === 'found';

  const texture = useMemo(
    () =>
      getLightSlabTexture({
        title: String(node.value),
        subtitle: `[${node.index}]`,
        badge: isFound ? 'FOUND' : isMid ? 'MID' : node.matchesTargetValue ? 'TARGET' : '',
        selected: isSelected,
        mid: isMid,
        found: isFound
      }),
    [node.value, node.index, node.matchesTargetValue, isSelected, isMid, isFound]
  );

  const { posY, posZ, scale, emissiveIntensity } = useSpring({
    posY: isFound ? 0.45 : isMid ? 0.34 : isSelected ? 0.26 : isDiscarded ? -0.45 : hovered ? 0.14 : 0,
    posZ: isSelected ? 0.42 : isDiscarded ? -0.42 : hovered ? 0.18 : 0,
    scale: isSelected || isFound ? 1.12 : hovered ? 1.06 : isDiscarded ? 0.88 : 1,
    emissiveIntensity: isFound ? 0.36 : isMid || isSelected ? 0.28 : hovered ? 0.14 : 0.04,
    config: { tension: 240, friction: 22 }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  return (
    <animated.group
      position-x={node.position[0]}
      position-y={posY.to((y) => node.position[1] + y)}
      position-z={posZ.to((z) => node.position[2] + z)}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <RoundedBox args={[1.18, 1.48, 0.34]} radius={0.09} smoothness={3}>
        <animated.meshStandardMaterial
          color={isDiscarded ? '#cbd5e1' : '#e2e8f0'}
          roughness={0.22}
          metalness={0.18}
          emissive={isFound ? '#10b981' : isSelected || isMid ? '#4f46e5' : '#6366f1'}
          emissiveIntensity={emissiveIntensity}
          transparent
          opacity={isDiscarded ? 0.4 : 0.99}
        />
      </RoundedBox>
      <mesh position={[0, 0, 0.175]}>
        <planeGeometry args={[1.08, 1.36]} />
        <meshBasicMaterial map={texture} transparent opacity={isDiscarded ? 0.45 : 1} />
      </mesh>
    </animated.group>
  );
}

function ConceptNode({ node, isSelected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const shortLabel = node.title.split('·')[1]?.trim() || node.title;
  const texture = useMemo(
    () => getLightConceptTexture(node.id, shortLabel, isSelected),
    [node.id, shortLabel, isSelected]
  );

  const { scale, liftY } = useSpring({
    scale: isSelected ? 1.14 : hovered ? 1.07 : 1,
    liftY: isSelected ? 0.22 : hovered ? 0.12 : 0,
    config: { tension: 220, friction: 20 }
  });

  return (
    <Float speed={1.1} rotationIntensity={0.04} floatIntensity={0.12}>
      <animated.group
        position-x={node.position[0]}
        position-y={liftY.to((y) => node.position[1] + y)}
        position-z={node.position[2]}
        scale={scale}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <RoundedBox args={[1.76, 1.04, 0.2]} radius={0.08} smoothness={3}>
          <meshStandardMaterial
            color="#e0e7ff"
            roughness={0.22}
            metalness={0.15}
            emissive={isSelected ? '#4f46e5' : hovered ? '#6366f1' : '#818cf8'}
            emissiveIntensity={isSelected ? 0.35 : hovered ? 0.2 : 0.08}
          />
        </RoundedBox>
        <mesh position={[0, 0, 0.105]}>
          <planeGeometry args={[1.64, 0.92]} />
          <meshBasicMaterial map={texture} transparent />
        </mesh>
      </animated.group>
    </Float>
  );
}

/**
 * Light-themed Interactive 3D Concept & Array Stage with prominently enlarged blocks.
 */
export default function Scene3D({
  arrayNodes,
  conceptNodes,
  selectedNode,
  modeFilter,
  traceStep,
  focusGoal,
  resetSignal,
  onSelectNode,
  onClearSelection
}) {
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

  const showArray = modeFilter === 'all' || modeFilter === 'array' || modeFilter === 'trace';
  const showConcepts = modeFilter === 'all' || modeFilter === 'concepts';
  const conceptLinePts = useMemo(() => conceptNodes.map((c) => c.position), [conceptNodes]);

  return (
    <div ref={hostRef} className="h-full w-full">
      <Canvas
        dpr={[1, 2]}
        frameloop={inView ? 'always' : 'demand'}
        camera={{ position: DEFAULT_CAMERA.position, fov: 46, near: 0.1, far: 70 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
        onPointerMissed={() => onClearSelection()}
        aria-label="Interactive 3D Data Structure & Concept Stage"
      >
        <ambientLight intensity={0.9} />
        <hemisphereLight args={['#ffffff', '#c7d2fe', 1.15]} />
        <directionalLight position={[6, 8, 6]} intensity={1.35} color="#ffffff" />
        <pointLight position={[-5, 3, 4]} intensity={1.35} color="#06b6d4" />
        <pointLight position={[5, 2, 3]} intensity={1.15} color="#7c3aed" />

        <Sparkles count={28} scale={[12, 6, 6]} size={1.7} speed={0.22} opacity={0.45} color="#6366f1" />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, -0.5]}>
          <ringGeometry args={[4.4, 5.8, 64]} />
          <meshBasicMaterial color="#6366f1" transparent opacity={0.18} side={THREE.DoubleSide} />
        </mesh>

        {showArray &&
          arrayNodes.map((node) => {
            let traceState = 'normal';
            if (traceStep) {
              const inRange = node.index >= traceStep.low && node.index <= traceStep.high;
              if (!inRange) {
                traceState = 'discarded';
              } else if (node.index === traceStep.mid) {
                traceState = traceStep.decision === 'found' ? 'found' : 'mid';
              }
            }
            return (
              <ArraySlab
                key={node.id}
                node={node}
                isSelected={selectedNode?.id === node.id}
                traceState={traceState}
                onSelect={onSelectNode}
              />
            );
          })}

        {showConcepts && (
          <>
            <Line points={conceptLinePts} color="#6366f1" lineWidth={1.35} transparent opacity={0.45} />
            {conceptNodes.map((node) => (
              <ConceptNode
                key={node.id}
                node={node}
                isSelected={selectedNode?.id === node.id}
                onSelect={onSelectNode}
              />
            ))}
          </>
        )}

        <CameraRig focusGoal={focusGoal} resetSignal={resetSignal} />
      </Canvas>
    </div>
  );
}
