import { RenderedRide, hasAcceleration, loadFrames } from './RenderedRide';
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { motion } from 'framer-motion';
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
  type TeleportationMethodId,
  type WarpDesignSpellProps,
} from './types';
import './WarpDesignSpell.css';
import { drawPassage } from './passage';
import { BOX_FOV, CAMERA_DISTANCE, fit, RIDE_MS, ease, ramp, SPEED_LIMIT } from './journey';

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
  tardis: { position: [0.0, 0, CAMERA_DISTANCE], fov: BOX_FOV },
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
    <mesh ref={meshRef} position={[0, FLOOR_Y[method], 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial ref={matRef} map={texture} transparent opacity={0.38} depthWrite={false} />
    </mesh>
  );
};

// Leave ranges and non-year labels untouched.
function windingDate(label: string, p: number) {
  const match = label.match(/^(.*?)(\d{3,4})\s*(BCE|BC|CE|AD)?$/i);
  if (!match || /\d/.test(match[1]) || p >= 0.476) return label;
  const year = Number(match[2]) * (/^BC/i.test(match[3] ?? '') ? -1 : 1);
  const now = new Date().getFullYear();
  const tick = Math.round(now + (year - now) * ease(p, 0.1, 0.476));
  return match[1] + (tick < 0 ? -tick + ' BCE' : String(tick || 1));
}

function Ride({
  method,
  stateRef,
  onReady,
}: {
  method: TeleportationMethodId;
  stateRef: React.MutableRefObject<VehicleAnimationState>;
  onReady: () => void;
}) {
  const shadowRef = useRef({ opacity: 0.4, scale: 1, blur: 2 });
  const frames = useRef(0);
  useFrame(({ camera }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const zoom = fit(method, cam.aspect, stateRef.current.progress);
    if (cam.zoom !== zoom) {
      cam.zoom = zoom;
      cam.updateProjectionMatrix();
    }
    if (++frames.current === 2) onReady();
  }, -1);
  return (
    <>
      <StudioLighting intensity={1.04} />
      <VehicleModel3D method={method} stateRef={stateRef} shadowRef={shadowRef} />
      <DynamicStudioShadow method={method} shadowRef={shadowRef} />
    </>
  );
}

export const WarpDesignSpell: React.FC<WarpDesignSpellProps> = ({
  method,
  listingTitle,
  listingDate,
  destinationImage,
  destinationBgColor,
  reducedMotion,
  onComplete,
  onArrival,
  photoRef,
}) => {
  const [mode, setMode] = useState<'loading' | 'live' | 'still' | 'buffering' | 'film'>(() =>
    reducedMotion ? 'still' : hasAcceleration() ? 'loading' : 'buffering'
  );
  const sheets = useRef<HTMLImageElement[]>([]);
  const [muted, setMuted] = useState(getMuteState);
  const [p, setProgress] = useState(0);
  const audio = useRef<ReturnType<typeof startWarpAudio> | null>(null);
  const done = useRef(false);
  const stateRef = useRef<VehicleAnimationState>({ progress: 0 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const callbacks = useRef({ onComplete, onArrival });
  callbacks.current = { onComplete, onArrival };
  const finish = React.useCallback(() => {
    if (done.current) return;
    done.current = true;
    audio.current?.stop();
    callbacks.current.onComplete();
  }, []);
  useEffect(() => {
    if (mode !== 'loading' && mode !== 'buffering') return;
    let active = true;
    if (mode === 'buffering') {
      loadFrames(method)
        .then(images => {
          if (active) {
            sheets.current = images;
            setMode('film');
          }
        })
        .catch(() => {
          if (active) setMode('still');
        });
    }
    const timeout = setTimeout(() => setMode(current => (current === mode ? 'still' : current)), 2400);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [mode, method]);
  const preparing = mode === 'loading' || mode === 'buffering';
  useEffect(() => {
    if (done.current || (preparing && !reducedMotion)) return;
    const duration = reducedMotion ? REDUCED_MOTION_DURATION_MS : RIDE_MS;
    const start = performance.now();
    if (!reducedMotion) audio.current = startWarpAudio(method, duration);
    let id = 0,
      arriving = false;
    function tick(now: number) {
      if (done.current) return;
      const t = ramp(now - start, 0, duration);
      stateRef.current.progress = t;
      setProgress(t);
      if (!arriving && t >= 0.605) {
        arriving = true;
        callbacks.current.onArrival?.();
      }
      if (t >= 1) finish();
      else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    const safety = setTimeout(finish, duration + 500);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(safety);
      audio.current?.stop();
    };
  }, [preparing, reducedMotion, method, finish]);
  React.useLayoutEffect(() => {
    if (canvas.current && !reducedMotion)
      drawPassage(canvas.current, image.current, method, p, photoRef?.current ?? null, destinationBgColor);
  }, [p, reducedMotion, method, destinationBgColor, photoRef]);
  const toggle = () => {
    const next = toggleMute();
    setMuted(next);
    audio.current?.setMuted(next);
  };
  const car = method === 'delorean';
  const speed = Math.round(88 * ramp(p, 0.303, SPEED_LIMIT) ** 1.7);
  const caption = preparing
    ? 'Preparing your ride'
    : car
      ? p < 0.303
        ? 'Buckle up'
        : speed + ' mph'
      : method === 'tardis'
        ? p < 0.35
          ? 'Setting coordinates'
          : 'Step inside'
        : p < 0.27
          ? 'Turning the dial'
          : 'Opening the Eye';
  const stageOpacity = reducedMotion ? 1 - ease(p, 0.48, 1) : 1 - ease(p, 0.74, 0.793);
  const ui = reducedMotion ? stageOpacity : 1 - ease(p, 0.525, 0.609);
  const camera = CAMERA_CONFIG[method];

  const fallback = mode === 'still' || reducedMotion;
  const date = method === 'time-stone' && !reducedMotion ? windingDate(listingDate, p) : listingDate;
  return (
    <motion.div
      className="warp-spell-stage"
      role="dialog"
      aria-modal="true"
      aria-label={`Travelling to ${listingTitle} via ${VEHICLE_DISPLAY_NAMES[method]}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onKeyDown={e => {
        if (e.key === 'Escape') finish();
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: destinationBgColor,
          opacity: reducedMotion ? stageOpacity : 1 - ease(p, 0.905, 0.986),
        }}
      />
      <div
        className="warp-spell-studio-vignette"
        style={{ opacity: stageOpacity, backgroundColor: destinationBgColor }}
      />
      {preparing && !reducedMotion && (
        <div className="ride-wait" aria-label="Preparing your ride">
          <img src={FALLBACK_ICONS[method]} alt="" />
        </div>
      )}
      <div className="warp-spell-canvas-wrap" style={{ opacity: stageOpacity }}>
        {fallback && (
          <img
            alt=""
            className="ride-still"
            src={FALLBACK_ICONS[method]}
            style={{ opacity: 1 - ease(p, 0.425, 0.555) }}
          />
        )}
        {mode === 'film' && !reducedMotion && p < 0.74 && (
          <RenderedRide method={method} p={p} sheets={sheets.current} />
        )}
        {(mode === 'loading' || mode === 'live') && !reducedMotion && p < 0.744 && (
          <WebGLErrorBoundary
            fallback={null}
            onError={() => setMode(current => (current === 'loading' ? 'buffering' : 'still'))}
          >
            <Canvas
              dpr={[1, 1.5]}
              camera={{ ...camera, near: 0.1, far: 50 }}
              gl={{
                antialias: true,
                alpha: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 0.98,
              }}
              style={{ opacity: mode === 'live' ? 1 : 0 }}
            >
              <Suspense fallback={null}>
                <Ride method={method} stateRef={stateRef} onReady={() => setMode('live')} />
              </Suspense>
            </Canvas>
          </WebGLErrorBoundary>
        )}
      </div>
      <div className="warp-spell-caption-area" style={{ opacity: ui }}>
        <strong>{reducedMotion ? listingTitle : caption}</strong>
        <span>
          {VEHICLE_DISPLAY_NAMES[method]} <span style={{ color: METHOD_ACCENT_DOT[method] }}>•</span> {date}
        </span>
      </div>
      <img
        src="/images/warp_black_logo.svg"
        className="ride-logo"
        style={{ opacity: method === 'time-stone' && !reducedMotion ? 1 - ease(p, 0.155, 0.235) : ui }}
        alt="WarpBnB"
      />
      {destinationImage && <img hidden alt="" ref={image} src={destinationImage} />}
      {!reducedMotion && (
        <canvas
          ref={canvas}
          className="ride-passage"
          aria-hidden
          style={{ zIndex: car && p < 0.59 ? 1 : 6, opacity: 1 - ease(p, 0.973, 1) }}
        />
      )}
      <div
        className="warp-spell-controls"
        style={{ opacity: 1 - ease(p, 0.71, 0.77), visibility: p > 0.77 ? 'hidden' : 'visible' }}
      >
        {!reducedMotion && (
          <button
            type="button"
            className="warp-spell-pill-btn icon-only"
            onClick={toggle}
            aria-label={muted ? 'Unmute warp audio' : 'Mute warp audio'}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        )}
        <button
          type="button"
          autoFocus
          className="warp-spell-pill-btn"
          onClick={finish}
          aria-label="Skip warp transition"
        >
          Skip
        </button>
      </div>
    </motion.div>
  );
};
