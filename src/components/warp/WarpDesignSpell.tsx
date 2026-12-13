import { RenderedRide } from './RenderedRide';
import { ConfirmWarpParticles } from './ConfirmWarpParticles';
import { VehicleCanvas, hasAcceleration, loadFrames, posterUrl, type Film } from './rideAssets';
import {
  type CSSProperties,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useWarpClock, type Renderer } from './useWarpClock';

import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { VEHICLE_DISPLAY_NAMES, type WarpDesignSpellProps } from './types';
import './WarpDesignSpell.css';
import {
  modelExit,
  stoneLength,
  jewelRadius,
  ease,
  LIFT_START_MS,
  LIFT_MS,
  MODEL_SCALE,
  RIDES,
} from './journey';

// Soften the rim of the opening while keeping the checkout frosted outside.
// The gold setting recedes separately before the camera crosses the crystal.
function stoneMasks(p: number, radius?: string) {
  const rim = jewelRadius(p);
  const outer = 1 - ease(p, 0.559, 0.686);
  const bezel =
    outer < 1
      ? `radial-gradient(circle, black ${stoneLength(rim * 0.87)}, rgba(0,0,0,${outer}) ${stoneLength(rim * 1.04)})`
      : undefined;
  const lens = (alpha: number) =>
    radius
      ? `radial-gradient(circle, rgba(0,0,0,${alpha}) calc(${radius} - 5px), black calc(${radius} + 7px))`
      : undefined;
  // Rack focus as the opening grows, so a single letter never snaps
  // into focus in the middle of a still glowing stone.
  return { reveal: lens(0), focus: lens(1 - ease(p, 0.604, 0.701)), bezel };
}

export function WarpDesignSpell(props: WarpDesignSpellProps) {
  const { active, method, listingTitle, reducedMotion, origin } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Renderer>(() => (reducedMotion ? 'still' : 'idle'));
  const markReady = useCallback((slow: boolean) => {
    setMode(current => (current === 'loading' ? (slow ? 'buffering' : 'live') : current));
  }, []);
  const film = useRef<Film | null>(null);
  const { lift, wipe, p, radius, stateRef, modelRef, finish, muted, toggle } = useWarpClock(
    props,
    mode
  );

  useLayoutEffect(() => {
    if (!active) return;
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
  }, [active]);

  // Prepare only the chosen ride. Let rapid selection changes settle before
  // allocating a GPU context. A quick checkout can use the baked frames.
  useEffect(() => {
    if (mode !== 'idle' || reducedMotion) return;
    if (active || !hasAcceleration()) {
      setMode('buffering');
      return;
    }
    const timer = setTimeout(() => setMode('loading'), 300);
    return () => clearTimeout(timer);
  }, [active, mode, reducedMotion]);

  useEffect(() => {
    if (mode !== 'buffering') return;
    let cancelled = false;
    loadFrames(method)
      .then(sequence => {
        if (cancelled) {
          sequence.dispose();
          return;
        }
        film.current = sequence;
        setMode('film');
      })
      .catch(() => {
        if (!cancelled) setMode('still');
      });
    return () => {
      cancelled = true;
    };
  }, [mode, method]);

  const preparing = mode === 'idle' || mode === 'loading' || mode === 'buffering';
  useEffect(() => {
    if (!active || !preparing) return;
    const timeout = setTimeout(
      () =>
        setMode(current => (current === 'loading' || current === 'buffering' ? 'still' : current)),
      1600
    );
    return () => clearTimeout(timeout);
  }, [active, preparing]);
  useEffect(() => () => film.current?.dispose(), []);

  const fallback = mode === 'still' || reducedMotion;
  const car = method === 'delorean';
  const box = method === 'tardis';
  const exit = modelExit(method);
  const end = fallback ? 1 : RIDES[method].settled;
  const showPoster = lift < 1 || preparing || fallback;
  const stone = !fallback && method === 'time-stone';
  const shadow = box ? 1 - ease(p, 0.03, 0.244) : 1 - ease(p, 0.121, 0.256);
  const modelOpacity = fallback
    ? 1 - ease(p, 0.14, 0.96)
    : 1 - ease(p, car ? 0.789 : box ? 0.732 : 0.69, exit);
  const glass = reducedMotion
    ? 0
    : ease(lift, 0.061, 0.84) *
      (stone ? 1 - 0.23 * ease(p, 0.58, 0.73) : 1 - ease(p, fallback ? 0.081 : 0.712, end));
  const { reveal, focus, bezel } = stone && p > 0.559 ? stoneMasks(p, radius) : {};
  const bloom = stone ? ease(p, 0.407, 0.56) * (1 - ease(p, 0.594, 0.716)) : 0;
  const controls = ease(lift, 0.38, 0.78) * (1 - ease(p, end - 0.21, end - 0.077));

  // Animate the poster on the compositor while the final particles are
  // still drawing. Keep the shadow and camera locked to its final scale.
  const launch = `translate3d(${origin?.x ?? 0}px, ${origin?.y ?? 0}px, 0) scale(${(origin?.scale ?? 0.12) * MODEL_SCALE})`;
  const liftStyle = {
    '--launch': launch,
    '--arc': origin?.fromButton ? '0px' : '-24px',
    animationDuration: `${LIFT_MS}ms`,
    animationDelay: `${LIFT_START_MS}ms`,
    transform: `translate3d(0,0,0) scale(${MODEL_SCALE})`,
    opacity: lift === 0 ? 0 : modelOpacity * (origin?.fromButton ? ease(lift, 0, 0.22) : 1),
  } as CSSProperties;
  const centered = car ? 1 - ease(p, 0.08, 0.23) : 0;
  const offset = (factor: number) =>
    centered
      ? `translate(calc(min(3.1dvh, 2.74vw)*${centered * factor}),calc(min(2.8dvh, 2.48vw)*${-centered * factor}))`
      : undefined;

  return (
    <dialog
      ref={dialog}
      className={
        lift > 0 && origin && !origin.fromButton
          ? 'warp-spell-stage is-lifting'
          : 'warp-spell-stage'
      }
      aria-label={`Travelling to ${listingTitle} via ${VEHICLE_DISPLAY_NAMES[method]}`}
      onCancel={event => {
        event.preventDefault();
        finish();
      }}
    >
      {active && !reducedMotion && (
        <div
          aria-hidden
          className="ride-glass"
          style={{
            opacity: glass,
            maskImage: focus,
            WebkitMaskImage: focus,
          }}
        />
      )}
      {active && !reducedMotion && origin && wipe < 1 && (
        <ConfirmWarpParticles button={origin.button} progress={wipe} />
      )}
      <div
        aria-hidden
        className="ride-window"
        style={{ maskImage: reveal, WebkitMaskImage: reveal }}
      >
        {!reducedMotion && (
          <>
            {active && (
              <div ref={modelRef} className="ride-model" style={liftStyle}>
                {!car && <div className={'ride-shadow ' + method} style={{ opacity: shadow }} />}
                {showPoster && (
                  <div className="warp-spell-canvas-wrap" style={{ transform: offset(1) }}>
                    <img alt="" className={'ride-poster ' + method} src={posterUrl(method)} />
                  </div>
                )}
              </div>
            )}
            <div
              className="warp-spell-canvas-wrap"
              style={{
                opacity: showPoster ? 0 : modelOpacity,
                transform: offset(MODEL_SCALE),
                maskImage: bezel,
                WebkitMaskImage: bezel,
              }}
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
                      method={method}
                      stateRef={stateRef}
                      onReady={markReady}
                      playing={!showPoster}
                    />
                  </Suspense>
                </WebGLErrorBoundary>
              )}
            </div>
          </>
        )}
      </div>
      {bloom > 0 && (
        <div
          aria-hidden
          className="stone-bloom"
          style={{
            width: stoneLength(jewelRadius(p) * 4.4),
            opacity: bloom,
          }}
        />
      )}
      {radius && (
        <div
          aria-hidden
          className="stone-rim"
          style={
            {
              '--radius': radius,
              opacity: ease(p, 0.59, 0.679) * (1 - ease(p, 0.767, 0.871)),
            } as CSSProperties
          }
        />
      )}
      {active && !reducedMotion && (
        <div
          className="warp-spell-controls"
          style={{ opacity: controls, visibility: p > end - 0.077 ? 'hidden' : 'visible' }}
        >
          {!fallback && (
            <button
              type="button"
              className="warp-spell-pill-btn"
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
            <SkipForward size={16} aria-hidden />
          </button>
        </div>
      )}
    </dialog>
  );
}
