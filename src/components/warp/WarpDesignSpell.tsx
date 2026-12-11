import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import * as THREE from 'three';
import { getMuteState, toggleMute } from '../../lib/sound-effects';
import { startWarpAudio } from '../../lib/warp-audio';
import { getWarpLoadingMessages } from '../../lib/warp-loading-messages';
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
  delorean: { position: [0.0, 0.62, 3.65], fov: 35 },
  tardis: { position: [0.0, 0.42, 3.65], fov: 34 },
  'time-stone': { position: [0.0, 0.06, 3.85], fov: 35 },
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
  onProgressTick: (p: number) => void;
  onFinished: () => void;
}

const SpellDriver: React.FC<SpellSceneCanvasProps> = ({
  method,
  durationMs,
  stateRef,
  onProgressTick,
  onFinished,
}) => {
  const shadowRef = useRef({ opacity: 0.38, scale: 4.5, blur: 2.0 });
  const startTimeRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const lastReportRef = useRef(0);

  useFrame((state) => {
    const nowMs = state.clock.elapsedTime * 1000;
    if (startTimeRef.current === null) {
      startTimeRef.current = nowMs;
    }
    const elapsed = nowMs - startTimeRef.current;
    const p = Math.max(0, Math.min(1, elapsed / durationMs));
    stateRef.current.progress = p;

    if (elapsed - lastReportRef.current > 36 || p >= 1) {
      lastReportRef.current = elapsed;
      onProgressTick(p);
    }

    if (p >= 1 && !doneRef.current) {
      doneRef.current = true;
      onFinished();
    }
  });

  return (
    <>
      <StudioLighting intensity={1.04} />
      <Suspense fallback={null}>
        <VehicleModel3D method={method} stateRef={stateRef} shadowRef={shadowRef} />
      </Suspense>
      <DynamicStudioShadow method={method} shadowRef={shadowRef} />
    </>
  );
};

export const WarpDesignSpell: React.FC<WarpDesignSpellProps> = ({
  method,
  listingTitle,
  listingDate,
  destinationBgColor,
  reducedMotion,
  onComplete,
}) => {
  const durationMs = reducedMotion ? REDUCED_MOTION_DURATION_MS : WARP_SPELL_DURATION_MS[method];
  const messages = useMemo(() => getWarpLoadingMessages(listingTitle), [listingTitle]);

  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState<boolean>(() => getMuteState());
  const stateRef = useRef<VehicleAnimationState>({ progress: 0, interactive: false });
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
    if (reducedMotion) return;
    const controller = startWarpAudio(method, durationMs, getMuteState());
    audioRef.current = controller;
    return () => {
      controller.stop();
      audioRef.current = null;
    };
  }, [method, durationMs, reducedMotion]);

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
  }, [durationMs, reducedMotion]);

  const handleToggleMute = () => {
    const next = toggleMute();
    setMuted(next);
    audioRef.current?.setMuted(next);
  };

  // Two calm, well-paced deadpan status lines during the ~3.2s spell
  const messageIndex = progress < 0.52 ? 0 : Math.min(1, messages.length - 1);
  const currentMessage = messages[messageIndex] ?? 'Calibrating arrival window…';

  // Smoothly cross-fade studio white -> listing's destination pastel during final 32%
  const destBgOpacity = Math.max(0, Math.min(1, (progress - 0.64) / 0.30));

  // Signature per-vehicle finishing optical spells (light, bright, tactile — zero dark sci-fi)
  const deloreanLaunchT = Math.max(0, Math.min(1, (progress - 0.66) / 0.30));
  const tardisHaloPulse =
    method === 'tardis' && progress > 0.22
      ? Math.sin(Math.min(1, (progress - 0.22) / 0.72) * Math.PI) *
        (0.55 + 0.45 * Math.sin(progress * Math.PI * 6))
      : 0;
  const timeStoneRippleT = Math.max(0, Math.min(1, (progress - 0.56) / 0.42));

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
      aria-live="polite"
      aria-label={`Warping via ${VEHICLE_DISPLAY_NAMES[method]}`}
    >
      {/* Seamless studio-white -> listing's exact pastel backdrop transition */}
      <div
        className="warp-spell-backdrop"
        style={{
          backgroundColor: destinationBgColor,
          opacity: destBgOpacity,
        }}
      />
      <div className="warp-spell-studio-vignette" />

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

      {/* TARDIS soft golden-blue studio shimmer halo during phase pulses */}
      {method === 'tardis' && !reducedMotion && (
        <div
          className="warp-spell-tardis-halo"
          style={{
            opacity: Math.max(0, tardisHaloPulse * 0.9),
            transform: `translate(-50%, -50%) scale(${0.86 + tardisHaloPulse * 0.24})`,
          }}
        />
      )}

      {/* Main Studio 3D Miniature Stage */}
      <div className="warp-spell-canvas-wrap">
        {reducedMotion ? (
          staticFallback
        ) : (
          <WebGLErrorBoundary fallback={staticFallback}>
            <Canvas
              dpr={[1, 2]}
              camera={{ position: cam.position, fov: cam.fov, near: 0.1, far: 50 }}
              gl={{
                antialias: true,
                alpha: true,
                preserveDrawingBuffer: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.06,
              }}
              style={{ background: 'transparent' }}
            >
              <SpellDriver
                method={method}
                durationMs={durationMs}
                stateRef={stateRef}
                onProgressTick={setProgress}
                onFinished={finishOnce}
              />
            </Canvas>
          </WebGLErrorBoundary>
        )}
      </div>

      {/* DeLorean crisp warm amber launch sheen wipe */}
      {method === 'delorean' && !reducedMotion && deloreanLaunchT > 0 && (
        <div
          className="warp-spell-delorean-sheen"
          style={{
            opacity: Math.sin(deloreanLaunchT * Math.PI) * 0.85,
            transform: `translateX(${-45 + deloreanLaunchT * 115}%)`,
          }}
        />
      )}

      {/* Time Stone crisp emerald-gold concentric radial light ripple */}
      {method === 'time-stone' && !reducedMotion && timeStoneRippleT > 0 && (
        <div
          className="warp-spell-timestone-ripple"
          style={{
            opacity: Math.sin(timeStoneRippleT * Math.PI) * 0.92,
            transform: `scale(${0.25 + Math.pow(timeStoneRippleT, 0.78) * 6.4})`,
          }}
        />
      )}

      {/* Whisper-quiet deadpan status caption */}
      <div className="warp-spell-caption-area">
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
            key={currentMessage}
            className="warp-spell-status-line"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 7, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -5, filter: 'blur(3px)' }}
            transition={{ duration: reducedMotion ? 0.15 : 0.34, ease: [0.22, 1, 0.36, 1] }}
          >
            {currentMessage}
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
