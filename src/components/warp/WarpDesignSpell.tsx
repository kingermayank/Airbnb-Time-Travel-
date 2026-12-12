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
import { ArrivalBackdrop } from '../ArrivalBackdrop';
import { BOX_FOV, CAMERA_DISTANCE, fit, MODEL_EXIT, flight, RIDE_MS, ease, ramp } from './journey';

const FALLBACK_ICONS: Record<TeleportationMethodId, string> = {
  delorean: '/models/posters/delorean.webp',
  tardis: '/models/posters/tardis.webp',
  'time-stone': '/models/posters/time-stone.webp',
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
  destinationBgColor,
  reducedMotion,
  onComplete,
  onArrival,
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
  const fallback = mode === 'still' || reducedMotion;
  const preparing = mode === 'loading' || mode === 'buffering';
  useEffect(() => {
    if (done.current || (preparing && !fallback)) return;
    const duration = fallback ? REDUCED_MOTION_DURATION_MS : RIDE_MS;
    const start = performance.now();
    if (!fallback) audio.current = startWarpAudio(method, duration);
    const tap = { delorean: 0.525, tardis: 0.283, 'time-stone': 0.615 }[method];
    let tapped = false;
    let id = 0,
      arriving = false;
    function tick(now: number) {
      if (done.current) return;
      const t = ramp(now - start, 0, duration);
      stateRef.current.progress = t;
      setProgress(t);
      if (!tapped && t >= tap && !fallback) {
        tapped = true;
        if (!getMuteState() && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(9);
      }
      if (!arriving && t >= (fallback ? 0.38 : 0.703)) {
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
  }, [preparing, fallback, method, finish]);
  const toggle = () => {
    const next = toggleMute();
    setMuted(next);
    audio.current?.setMuted(next);
  };
  const car = method === 'delorean';
  const box = method === 'tardis';
  const visible = fallback ? 1 - ease(p, 0.44, 1) : 1 - ease(p, 0.786, 0.944);
  const caption = fallback ? visible : 1 - ease(p, car ? 0.235 : 0.281, car ? 0.321 : 0.392);
  const shadow = car
    ? 1 - ease(p, 0.282, 0.39)
    : box
      ? 1 - ease(p, 0.161, 0.456)
      : 1 - ease(p, 0.121, 0.256);
  const modelOpacity = fallback
    ? visible
    : car
      ? 1 - ease(p, 0.766, MODEL_EXIT)
      : box
        ? (1 - 0.145 * flight(p).pulse) * (1 - ease(p, 0.727, 0.814))
        : 1 - ease(p, 0.753, MODEL_EXIT);
  const centerCar = car ? 1 - ease(p, 0.196, 0.34) : 0;
  const offset = centerCar
    ? `translate(calc(min(4.6vh, 4.07vw) * ${centerCar}), calc(min(4.1vh, 3.63vw) * ${-centerCar}))`
    : undefined;
  const camera = CAMERA_CONFIG[method];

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
        className="ride-surface"
        style={{ backgroundColor: destinationBgColor, opacity: visible }}
      >
        <ArrivalBackdrop still />
      </div>
      <div className={'ride-shadow ' + method} style={{ opacity: fallback ? visible : shadow }} />
      <div className="warp-spell-canvas-wrap" style={{ opacity: modelOpacity, transform: offset }}>
        {(preparing || fallback) && (
          <img alt="" className={'ride-poster ' + method} src={FALLBACK_ICONS[method]} />
        )}
        {mode === 'film' && !reducedMotion && p < MODEL_EXIT && (
          <RenderedRide method={method} p={p} sheets={sheets.current} />
        )}
        {(mode === 'loading' || mode === 'live') && !reducedMotion && p < MODEL_EXIT && (
          <WebGLErrorBoundary
            fallback={null}
            onError={() => setMode(current => (current === 'loading' ? 'buffering' : 'still'))}
          >
            <Canvas
              dpr={[1, 1.5]}
              camera={{ ...camera, near: box ? 10 : 0.1, far: 50 }}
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
      <div className="warp-spell-caption-area" style={{ opacity: caption }}>
        <strong>{VEHICLE_DISPLAY_NAMES[method]}</strong>
        <span>
          {listingTitle} <span style={{ color: METHOD_ACCENT_DOT[method] }}>•</span> {listingDate}
        </span>
      </div>
      <img
        src="/images/warp_black_logo.svg"
        className="ride-logo"
        style={{ opacity: visible }}
        alt="WarpBnB"
      />
      <div
        className="warp-spell-controls"
        style={{ opacity: 1 - ease(p, 0.708, 0.792), visibility: p > 0.792 ? 'hidden' : 'visible' }}
      >
        {!fallback && (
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
