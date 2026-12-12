import { RenderedRide } from './RenderedRide';
import { VehicleCanvas, hasAcceleration, loadFrames, posterUrl, type Film } from './rideAssets';
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useWarpClock, type Renderer } from './useWarpClock';

import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import {
  VEHICLE_DISPLAY_NAMES,
  type TeleportationMethodId,
  type WarpDesignSpellProps,
} from './types';
import './WarpDesignSpell.css';
import { ArrivalBackdrop } from '../ArrivalBackdrop';
import { modelExit, aperture, ease, mix, RIDES } from './journey';

const METHOD_ACCENT_DOT: Record<TeleportationMethodId, string> = {
  delorean: '#ff7a1a',
  tardis: '#2155a8',
  'time-stone': '#18b55d',
};

export function WarpDesignSpell(props: WarpDesignSpellProps) {
  const { method, listingTitle, listingDate, destinationBgColor, reducedMotion, origin } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Renderer>(() =>
    reducedMotion ? 'still' : hasAcceleration() ? 'loading' : 'buffering'
  );
  const markReady = useCallback(() => {
    setMode(current => (current === 'loading' ? 'live' : current));
  }, []);
  const film = useRef<Film | null>(null);
  const { lift, p, stateRef, finish, muted, toggle } = useWarpClock(props, mode);

  useLayoutEffect(() => {
    const node = dialog.current!;
    const body = document.body;
    const previous = body.style.overflow;
    body.style.overflow = 'hidden';
    node.showModal();
    node.querySelector<HTMLButtonElement>('.ride-skip')?.focus({ preventScroll: true });
    return () => {
      node.close();
      body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (mode !== 'loading' && mode !== 'buffering') return;
    let active = true;
    if (mode === 'buffering') {
      loadFrames(method)
        .then(sequence => {
          if (!active) {
            sequence.dispose();
            return;
          }
          film.current = sequence;
          setMode('film');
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
  useEffect(() => () => film.current?.dispose(), []);

  const fallback = mode === 'still' || reducedMotion;
  const preparing = mode === 'loading' || mode === 'buffering';
  const car = method === 'delorean';
  const box = method === 'tardis';
  const exit = modelExit(method);
  const end = fallback ? 1 : RIDES[method].settled;
  const showPoster = lift < 1 || preparing || fallback;
  const surface = reducedMotion ? ease(p, 0, 0.385) : ease(lift, 0.075, 0.743);
  const visible = fallback
    ? 1 - ease(p, 0.43, 1)
    : car
      ? 1 - ease(p, 0.824, end)
      : box
        ? 1 - ease(p, 0.702, end)
        : 1;
  const caption =
    ease(lift, 0.6, 1) * (fallback ? visible : 1 - ease(p, car ? 0.13 : 0.18, car ? 0.216 : 0.27));
  const shadow = box ? 1 - ease(p, 0.051, 0.325) : 1 - ease(p, 0.121, 0.256);
  const modelOpacity = fallback
    ? visible
    : car
      ? 1 - ease(p, 0.839, exit)
      : box
        ? 1 - ease(p, 0.725, 0.805)
        : 1;

  // The transparent first frame is lifted in its own layer. Keep the GPU
  // viewport at full resolution throughout, unaffected by the CSS transform.
  const travel = 1 - (1 - lift) ** 3 * (1 + 3 * lift);
  const scale = mix(origin?.scale ?? 0.12, 1, travel) + 0.018 * Math.sin(Math.PI * lift) ** 2;
  const dx = (origin?.x ?? 0) * (1 - travel);
  const dy = (origin?.y ?? 0) * (1 - travel) - Math.sin(Math.PI * travel) * 46;
  const liftTransform = `translate3d(${dx}px,${dy}px,0) scale(${scale})`;
  const centered = car ? 1 - ease(p, 0.08, 0.23) : 0;
  const offset = centered
    ? `translate(calc(min(3.1dvh, 2.74vw)*${centered}),calc(min(2.8dvh, 2.48vw)*${-centered}))`
    : undefined;

  // A true hole through the gem and surface. The page underneath is the
  // live confirmation, with its actual listing, status and controls.
  const radius = !fallback && method === 'time-stone' ? aperture(p) * 200 : 0;
  const feather = Math.min(3.5, radius * 0.33);
  const maskImage =
    radius > 0
      ? `radial-gradient(circle farthest-corner, transparent ${radius - feather}%, black ${radius + feather}%)`
      : undefined;
  const controls = ease(lift, 0.38, 0.78) * (1 - ease(p, end - 0.12, end - 0.016));
  const insideStone = !fallback && method === 'time-stone' ? ease(p, 0.538, 0.648) : 0;
  const inCabin = car && !fallback ? ease(p, 0.182, 0.277) * (1 - ease(p, 0.532, 0.605)) : 0;

  return (
    <dialog
      ref={dialog}
      className="warp-spell-stage"
      aria-label={`Travelling to ${listingTitle} via ${VEHICLE_DISPLAY_NAMES[method]}`}
      onCancel={event => {
        event.preventDefault();
        finish();
      }}
    >
      <div className="ride-window" style={{ maskImage, WebkitMaskImage: maskImage }}>
        <div
          className="ride-surface"
          style={{ backgroundColor: destinationBgColor, opacity: surface * visible }}
        >
          <ArrivalBackdrop still />
        </div>
        {!reducedMotion && (
          <>
            <div
              className="ride-model"
              style={{
                opacity: modelOpacity * (origin?.fromButton ? ease(lift, 0, 0.22) : 1),
                transform: showPoster ? liftTransform : undefined,
              }}
            >
              {!car && <div className={'ride-shadow ' + method} style={{ opacity: shadow }} />}
              {showPoster && (
                <div className="warp-spell-canvas-wrap" style={{ transform: offset }}>
                  <img alt="" className={'ride-poster ' + method} src={posterUrl(method)} />
                </div>
              )}
            </div>
            <div
              className="warp-spell-canvas-wrap"
              style={{ opacity: showPoster ? 0 : modelOpacity, transform: offset }}
            >
              {mode === 'film' && film.current && p < exit && (
                <RenderedRide method={method} p={p} film={film.current} />
              )}
              {(mode === 'loading' || mode === 'live') && p < exit && (
                <WebGLErrorBoundary
                  fallback={null}
                  onError={() =>
                    setMode(current => (current === 'loading' ? 'buffering' : 'still'))
                  }
                >
                  <Suspense fallback={null}>
                    <VehicleCanvas
                      kind="ride"
                      method={method}
                      stateRef={stateRef}
                      onReady={markReady}
                    />
                  </Suspense>
                </WebGLErrorBoundary>
              )}
            </div>
            {radius > 0 && radius < 105 && (
              <div
                className="ride-surface"
                style={{
                  zIndex: 3,
                  background: `radial-gradient(circle farthest-corner, transparent ${radius - feather}%, #f2ffda99 ${radius + feather * 0.3}%, transparent ${radius + feather * 1.7}%)`,
                }}
              />
            )}
            <div className="warp-spell-caption-area" style={{ opacity: caption }}>
              <strong>{VEHICLE_DISPLAY_NAMES[method]}</strong>
              <span>
                {listingTitle} <span style={{ color: METHOD_ACCENT_DOT[method] }}>•</span>{' '}
                {listingDate}
              </span>
            </div>
            <img
              src="/images/warp_black_logo.svg"
              className="ride-logo"
              style={{ opacity: ease(lift, 0.55, 0.88) * visible * (1 - inCabin - insideStone) }}
              alt="WarpBnB"
            />
          </>
        )}
      </div>
      {!reducedMotion && (
        <div
          className="warp-spell-controls"
          style={{ opacity: controls, visibility: p > end - 0.016 ? 'hidden' : 'visible' }}
        >
          {!fallback && (
            <button
              type="button"
              className="warp-spell-pill-btn icon-only"
              onClick={toggle}
              aria-label={muted ? 'Unmute warp audio' : 'Mute warp audio'}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          )}
          <button
            type="button"
            className="warp-spell-pill-btn ride-skip"
            onClick={finish}
            aria-label="Skip warp transition"
          >
            Skip
          </button>
        </div>
      )}
    </dialog>
  );
}
