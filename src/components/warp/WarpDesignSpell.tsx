import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import * as THREE from 'three';
import { getMuteState, toggleMute } from '../../lib/sound-effects';
import { startWarpAudio } from '../../lib/warp-audio';

import { StudioLighting } from './StudioLighting';
import { VehicleModel3D, type VehicleAnimationState } from './VehicleModel3D';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import {
  REDUCED_MOTION_DURATION_MS,
  VEHICLE_DISPLAY_NAMES,
  WARP_SPELL_DURATION_MS,
  type TeleportationMethodId,
  type WarpDesignSpellProps,
} from './types';
import './WarpDesignSpell.css';

const FALLBACK_ICONS: Record<TeleportationMethodId, string> = {
  delorean: '/images/vehicles/delorean.png',
  tardis: '/images/vehicles/tardis.png',
  'time-stone': '/images/vehicles/timestone.png',
};

const METHOD_ACCENT_DOT: Record<TeleportationMethodId, string> = {
  delorean: '#ff7a1a',
  tardis: '#2155a8',
  'time-stone': '#18b55d',
};

const FLOOR_Y: Record<TeleportationMethodId, number> = {
  delorean: -0.43,
  tardis: -0.77,
  'time-stone': -1.12,
};

const CAMERA_CONFIG: Record<TeleportationMethodId, { position: [number, number, number]; fov: number }> = {
  delorean: { position: [0.0, 1.36, 6.9], fov: 26 },
  tardis: { position: [0.0, 0, 6.8], fov: 27 },
  'time-stone': { position: [0.0, 0, 6.8], fov: 26 },
};

/**
 * Generates a buttery-smooth soft studio Gaussian floor shadow texture once in memory.
 * Updates opacity & scale smoothly at 60fps in useFrame with zero shadow-map flicker or cost.
 */
function useStudioShadowTexture() {
  return useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
      grad.addColorStop(0.0, 'rgba(24, 20, 16, 0.56)');
      grad.addColorStop(0.32, 'rgba(24, 20, 16, 0.28)');
      grad.addColorStop(0.64, 'rgba(24, 20, 16, 0.08)');
      grad.addColorStop(1.0, 'rgba(24, 20, 16, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);
}

const DynamicStudioShadow: React.FC<{
  method: TeleportationMethodId;
  shadowRef: React.MutableRefObject<{ opacity: number; scale: number; blur: number }>;
}> = ({ method, shadowRef }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const texture = useStudioShadowTexture();

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame(() => {
    if (!meshRef.current || !matRef.current) return;
    const s = shadowRef.current;
    matRef.current.opacity = Math.max(0, Math.min(1, s.opacity));
    const baseRadius = method === 'delorean' ? 2.55 : method === 'tardis' ? 1.85 : 1.35;
    const spread = baseRadius * (0.85 + s.blur * 0.14);
    meshRef.current.scale.set(spread, spread * (method === 'delorean' ? 1.25 : 1.0), 1);
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, FLOOR_Y[method], 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        ref={matRef}
        map={texture}
        transparent
        opacity={0.38}
        depthWrite={false}
      />
    </mesh>
  );
};

interface SpellSceneCanvasProps {
  method: TeleportationMethodId;
  durationMs: number;
  stateRef: React.MutableRefObject<VehicleAnimationState>;
  onReady: () => void;
  onProgressTick: (p: number) => void;
  onFinished: () => void;
}

const SpellDriver: React.FC<SpellSceneCanvasProps> = ({
  method,
  durationMs,
  stateRef,
  onReady,
  onProgressTick,
  onFinished,
}) => {
  const shadowRef = useRef({ opacity: 0.38, scale: 4.5, blur: 2.0 });
  const startTimeRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const lastReportRef = useRef(0);
  const warmed = useRef(false);

  useFrame((state) => {
    // Fit the widest pose in portrait without changing the viewing angle.
    const camera = state.camera as THREE.PerspectiveCamera;
    const minAspect = method === 'delorean' ? 0.93 : method === 'tardis' ? 0.71 : 0.66;
    const zoom = Math.min(1, camera.aspect / minAspect);
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    // Let the renderer compile the material variants before starting the clock.
    if (!warmed.current) {
      warmed.current = true;
      return;
    }
    const nowMs = state.clock.elapsedTime * 1000;
    if (startTimeRef.current === null) {
      startTimeRef.current = nowMs;
      onReady();
    }
    const elapsed = nowMs - startTimeRef.current;
    const p = Math.max(0, Math.min(1, elapsed / durationMs));
    stateRef.current.progress = p;

    if (!doneRef.current && (elapsed - lastReportRef.current > 15 || p >= 1)) {
      lastReportRef.current = elapsed;
      onProgressTick(p);
    }

    if (p >= 1 && !doneRef.current) {
      doneRef.current = true;
      onFinished();
    }
  }, -1);

  return (
    <>
      <StudioLighting intensity={1.04} />
      <VehicleModel3D method={method} stateRef={stateRef} shadowRef={shadowRef} />
      <DynamicStudioShadow method={method} shadowRef={shadowRef} />
    </>
  );
};

export const WarpDesignSpell: React.FC<WarpDesignSpellProps> = ({
  method,
  listingDate,
  destinationImage,
  destinationBgColor,
  reducedMotion,
  onComplete,
}) => {
  const durationMs = reducedMotion ? REDUCED_MOTION_DURATION_MS : WARP_SPELL_DURATION_MS[method];


  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState<boolean>(() => getMuteState());
  const stateRef = useRef<VehicleAnimationState>({ progress: 0, interactive: false, destinationImage });
  const completedRef = useRef(false);
  const audioRef = useRef<ReturnType<typeof startWarpAudio> | null>(null);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    audioRef.current?.stop();
    onComplete();
  };

  // Start tactile procedural sound design aligned with this 3D spell
  useEffect(() => {
    if (!ready || reducedMotion || completedRef.current) return;
    const controller = startWarpAudio(method, durationMs, getMuteState());
    audioRef.current = controller;
    return () => {
      controller.stop();
      audioRef.current = null;
    };
  }, [method, durationMs, reducedMotion, ready]);

  // Safety timer (also drives reduced-motion calm fade)
  useEffect(() => {
    if (reducedMotion) {
      const mid = window.setTimeout(() => setProgress(0.65), Math.round(durationMs * 0.45));
      const end = window.setTimeout(() => finishOnce(), durationMs);
      return () => {
        window.clearTimeout(mid);
        window.clearTimeout(end);
      };
    }
    const safety = window.setTimeout(() => finishOnce(), durationMs + 750);
    return () => window.clearTimeout(safety);
  }, [durationMs, reducedMotion, ready]);

  const handleToggleMute = () => {
    const next = toggleMute();
    setMuted(next);
    audioRef.current?.setMuted(next);
  };

  const ramp = (start: number, end: number) => Math.min(1, Math.max(0, (progress - start) / (end - start)));
  const speed = Math.round(88 * ramp(0.43, 0.745) ** 1.6);
  const currentMessage = reducedMotion ? 'Preparing your trip' : {
    delorean: progress < 0.43 ? 'Buckle up' : `${speed} mph`,
    tardis: progress < 0.53 ? 'Setting the coordinates' : 'Step through the doors',
    'time-stone': progress < 0.38 ? 'Winding the clock' : 'Opening the Eye',
  }[method];
  const reveal = reducedMotion ? progress : ramp(0.82, 0.99);
  const clipPath = {
    delorean: `polygon(${110 - 124 * reveal}% 0,100% 0,100% 100%,${100 - 124 * reveal}% 100%)`,
    tardis: 'none',
    'time-stone': `circle(${72 * reveal}% at 50% 50%)`,
  }[method];

  const cam = CAMERA_CONFIG[method];

  const staticFallback = (
    <motion.img
      src={FALLBACK_ICONS[method]}
      alt={VEHICLE_DISPLAY_NAMES[method]}
      initial={{ opacity: 0, scale: 0.92, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{
        width: 240,
        height: 240,
        objectFit: 'contain',
        filter: 'drop-shadow(0 22px 26px rgba(24, 20, 16, 0.16))',
      }}
    />
  );

  return (
    <motion.div
      className="warp-spell-stage"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      style={{ backgroundColor: '#ffffff' }}
      role="group"
      aria-label={`Warping via ${VEHICLE_DISPLAY_NAMES[method]}`}
    >
      <div className="warp-spell-studio-vignette" />
      <div className="warp-spell-backdrop" style={{
        backgroundColor: destinationBgColor,
        clipPath: reducedMotion ? undefined : clipPath,
        opacity: reducedMotion || method === 'tardis' ? reveal ** 2 : 1,
      }} />

      {/* Minimal top-right controls (Mute + Skip) */}
      <div className="warp-spell-controls">
        {!reducedMotion && (
          <button
            type="button"
            className="warp-spell-pill-btn icon-only"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute warp audio' : 'Mute warp audio'}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={15} strokeWidth={2} /> : <Volume2 size={15} strokeWidth={2} />}
          </button>
        )}
        <button
          type="button"
          className="warp-spell-pill-btn"
          onClick={finishOnce}
          aria-label="Skip warp transition"
        >
          Skip
        </button>
      </div>

      {/* Main Studio 3D Miniature Stage */}
      <div className="warp-spell-canvas-wrap">
        {!ready && !reducedMotion && <div style={{ position: 'absolute' }}>{staticFallback}</div>}
        {reducedMotion ? (
          staticFallback
        ) : (
          <WebGLErrorBoundary fallback={ready ? staticFallback : null}>
            <Canvas
              dpr={[1, 1.5]}
              camera={{ position: cam.position, fov: cam.fov, near: 0.1, far: 50 }}
              gl={{
                antialias: true,
                alpha: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 0.91,
              }}
              style={{ background: 'transparent' }}
            >
              <Suspense fallback={null}>
                <SpellDriver
                  method={method}
                  durationMs={durationMs}
                  stateRef={stateRef}
                  onReady={() => setReady(true)}
                  onProgressTick={setProgress}
                  onFinished={finishOnce}
                />
              </Suspense>
            </Canvas>
          </WebGLErrorBoundary>
        )}
      </div>

      {/* Whisper-quiet deadpan status caption */}
      <div className="warp-spell-caption-area" style={{ opacity: reducedMotion ? 1 : 1 - (method === 'delorean' ? ramp(0.82, 0.89) : ramp(0.68, 0.8)) }}>
        <div className="warp-spell-era-chip">
          <span
            className="warp-spell-era-dot"
            style={{ backgroundColor: METHOD_ACCENT_DOT[method] }}
          />
          <span>
            {VEHICLE_DISPLAY_NAMES[method]} · {listingDate}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.p
            key={method === 'delorean' && progress >= 0.43 ? 'speed' : currentMessage}
            className="warp-spell-status-line"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 7, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -5, filter: 'blur(3px)' }}
            transition={{ duration: reducedMotion ? 0.15 : 0.14, ease: [0.22, 1, 0.36, 1] }}
          >
            {currentMessage}
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
