import { RenderedRide } from './RenderedRide';
import { hasAcceleration, loadFrames } from './rideAssets';
import React, { Suspense, useEffect, useRef, useState } from 'react';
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
import { drawPassage, loadEffects } from './passage';
import { BOX_FOV, CAMERA_DISTANCE, fit, RIDE_MS, ease, ramp } from './journey';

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

const CAMERA_CONFIG: Record<
  TeleportationMethodId,
  { position: [number, number, number]; fov: number }
> = {
  delorean: { position: [0.0, 1.36, 6.9], fov: 26 },
  tardis: { position: [0.0, 0, CAMERA_DISTANCE], fov: BOX_FOV },
  'time-stone': { position: [0.0, 0, 6.8], fov: 26 },
};

function Ride({
  method,
  stateRef,
  onReady,
}: {
  method: TeleportationMethodId;
  stateRef: React.MutableRefObject<VehicleAnimationState>;
  onReady: () => void;
}) {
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
      <VehicleModel3D method={method} stateRef={stateRef} />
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
  const sky = useRef<HTMLCanvasElement>(null);
  const effects = useRef<ReturnType<typeof loadEffects>>({});
  useEffect(() => {
    if (!reducedMotion) effects.current = loadEffects(method);
  }, [method, reducedMotion]);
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
    const timeout = setTimeout(
      () => setMode(current => (current === mode ? 'still' : current)),
      2400
    );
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
      if (!arriving && t >= 0.44) {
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
    if (sky.current && canvas.current && !reducedMotion)
      drawPassage(
        sky.current,
        canvas.current,
        image.current,
        method,
        p,
        photoRef?.current ?? null,
        effects.current
      );
  }, [p, reducedMotion, method, photoRef]);
  const toggle = () => {
    const next = toggleMute();
    setMuted(next);
    audio.current?.setMuted(next);
  };
  const car = method === 'delorean';
  const box = method === 'tardis';
  const night =
    ease(p, 0.147, 0.292) *
    (1 - ease(p, box ? 0.81 : car ? 0.932 : 0.808, box ? 0.89 : car ? 0.95 : 0.923));
  const ui = reducedMotion ? 1 - ease(p, 0.48, 1) : 1 - ease(p, 0.124, 0.21);
  const visibility = reducedMotion ? ui : 1 - ease(p, 0.28, 0.314);
  const modelOpacity = reducedMotion
    ? ui
    : car
      ? 1 - ease(p, 0.535, 0.555)
      : box
        ? (1 - ease(p, 0.55, 0.602)) * (1 - 0.16 * Math.sin(p * 21.52) ** 4 * ease(p, 0.12, 0.26))
        : 1 - ease(p, 0.532, 0.608);
  const camera = CAMERA_CONFIG[method];

  const fallback = mode === 'still' || reducedMotion;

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
          opacity: visibility,
        }}
      />
      <div
        className="warp-spell-studio-vignette"
        style={{ opacity: visibility, backgroundColor: destinationBgColor }}
      />
      {!reducedMotion && (
        <canvas ref={sky} className="ride-sky" aria-hidden style={{ opacity: night }} />
      )}
      {preparing && !reducedMotion && (
        <div className="ride-wait" aria-label="Preparing your ride">
          <img src={FALLBACK_ICONS[method]} alt="" />
        </div>
      )}
      {!reducedMotion && !preparing && (
        <div className={'ride-shadow ' + method} style={{ opacity: 1 - ease(p, 0.11, 0.27) }} />
      )}
      <div className="warp-spell-canvas-wrap" style={{ opacity: modelOpacity }}>
        {fallback && (
          <img
            alt=""
            className="ride-still"
            src={FALLBACK_ICONS[method]}
            style={{ opacity: 1 - ease(p, 0.425, 0.555) }}
          />
        )}
        {mode === 'film' && !reducedMotion && p < 0.62 && (
          <RenderedRide method={method} p={p} sheets={sheets.current} />
        )}
        {(mode === 'loading' || mode === 'live') && !reducedMotion && p < 0.62 && (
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
        <strong>
          {preparing
            ? 'Preparing your ride'
            : reducedMotion
              ? listingTitle
              : VEHICLE_DISPLAY_NAMES[method]}
        </strong>
        <span>
          {listingTitle} <span style={{ color: METHOD_ACCENT_DOT[method] }}>•</span> {listingDate}
        </span>
      </div>
      <img
        src="/images/warp_black_logo.svg"
        className="ride-logo"
        style={{ opacity: ui }}
        alt="WarpBnB"
      />
      {destinationImage && <img hidden alt="" ref={image} src={destinationImage} />}
      {!reducedMotion && (
        <canvas
          ref={canvas}
          className="ride-passage"
          aria-hidden
          style={{ mixBlendMode: 'screen' }}
        />
      )}
      <div
        className="warp-spell-controls"
        style={{ opacity: 1 - ease(p, 0.58, 0.665), visibility: p > 0.665 ? 'hidden' : 'visible' }}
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
