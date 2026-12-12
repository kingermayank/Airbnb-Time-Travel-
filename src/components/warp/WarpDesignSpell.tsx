import { RenderedRide } from './RenderedRide';
import { ConfirmWarpParticles } from './ConfirmWarpParticles';
import { VehicleCanvas, hasAcceleration, loadFrames, posterUrl, type Film } from './rideAssets';
import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useWarpClock, type Renderer } from './useWarpClock';

import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { VEHICLE_DISPLAY_NAMES, type WarpDesignSpellProps } from './types';
import './WarpDesignSpell.css';
import {
  modelExit,
  aperture,
  jewelRadius,
  ease,
  mix,
  MODEL_SCALE,
  RIDES,
  STONE_ASPECT,
} from './journey';

// Use the same fitted height as the stone lens. The first mask clears
// the live page inside the gem. The second lets the metal and braid fall
// away independently, before the lens could fill the screen with colour.
function stoneMasks(p: number) {
  const length = (n: number) => {
    const height = n * 100 * MODEL_SCALE;
    return `min(${height}dvh, ${height / STONE_ASPECT}vw)`;
  };
  const hole = aperture(p);
  const rim = jewelRadius(p);
  const feather = Math.min(hole * 0.4, 0.012 + hole ** 2 * 0.361);
  const outer = 1 - ease(p, 0.535, 0.643);
  const inside = 1 - ease(p, 0.603, 0.715);
  const lensMask = (opacity: number) =>
    hole > 0
      ? `radial-gradient(circle, rgba(0,0,0,${opacity}) ${length(hole - feather)}, black ${length(hole + feather)})`
      : undefined;
  // Give the lens a few frames to focus before the type becomes readable.
  const reveal = lensMask(0);
  const focus = lensMask(inside);
  const bezel =
    outer < 1
      ? `radial-gradient(circle, black ${length(rim * 0.847)}, rgba(0,0,0,${outer}) ${length(rim * 0.987)})`
      : undefined;
  return { reveal, bezel, focus };
}

export function WarpDesignSpell(props: WarpDesignSpellProps) {
  const { method, listingTitle, reducedMotion, origin } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Renderer>(() =>
    reducedMotion ? 'still' : hasAcceleration() ? 'loading' : 'buffering'
  );
  const markReady = useCallback(() => {
    setMode(current => (current === 'loading' ? 'live' : current));
  }, []);
  const film = useRef<Film | null>(null);
  const { lift, wipe, p, stateRef, finish, muted, toggle } = useWarpClock(props, mode);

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
  const stone = !fallback && method === 'time-stone';
  const shadow = box ? 1 - ease(p, 0.03, 0.244) : 1 - ease(p, 0.121, 0.256);
  const modelOpacity = fallback
    ? 1 - ease(p, 0.14, 0.96)
    : 1 - ease(p, car ? 0.789 : box ? 0.732 : 0.69, exit);
  const glass = reducedMotion
    ? 0
    : ease(lift, 0.061, 0.84) * (1 - ease(p, fallback ? 0.081 : stone ? 0.645 : 0.712, end));
  const diffusion = ease(p, 0.18, 0.481) * (1 - ease(p, 0.531, 0.806));
  const blur = `blur(${glass * (15 + 10 * diffusion)}px) saturate(${1 - glass * 0.42})`;
  const { reveal, bezel, focus } = stone ? stoneMasks(p) : {};
  const controls = ease(lift, 0.38, 0.78) * (1 - ease(p, end - 0.21, end - 0.077));

  // The transparent first frame is lifted in its own layer. Keep the GPU
  // viewport at full resolution throughout, unaffected by the CSS transform.
  const travel = 1 - (1 - lift) ** 3 * (1 + 3 * lift);
  const scale = mix(origin?.scale ?? 0.12, 1, travel) + 0.018 * Math.sin(Math.PI * lift) ** 2;
  const dx = (origin?.x ?? 0) * (1 - travel);
  const dy = (origin?.y ?? 0) * (1 - travel) - Math.sin(Math.PI * travel) * 46;
  // Scale the poster and its shadow together. Translation stays in viewport
  // pixels so the first frame still sits exactly on the checkout selection.
  const liftTransform = `translate3d(${dx}px,${dy}px,0) scale(${scale * MODEL_SCALE})`;
  const centered = car ? 1 - ease(p, 0.08, 0.23) : 0;
  const offset = (factor: number) =>
    centered
      ? `translate(calc(min(3.1dvh, 2.74vw)*${centered * factor}),calc(min(2.8dvh, 2.48vw)*${-centered * factor}))`
      : undefined;

  return (
    <dialog
      ref={dialog}
      className="warp-spell-stage"
      style={
        {
          '--edge-blur': glass > 0 ? `blur(${6 * glass}px)` : undefined,
          '--lens': focus,
        } as CSSProperties
      }
      aria-label={`Travelling to ${listingTitle} via ${VEHICLE_DISPLAY_NAMES[method]}`}
      onCancel={event => {
        event.preventDefault();
        finish();
      }}
    >
      {!reducedMotion && (
        <div
          aria-hidden
          className="ride-glass"
          style={{
            backdropFilter: blur,
            WebkitBackdropFilter: blur,
            maskImage: focus,
            WebkitMaskImage: focus,
            backgroundColor: `rgba(255,255,255,${0.165 * glass})`,
          }}
        />
      )}
      {!reducedMotion && origin && wipe < 1 && (
        <ConfirmWarpParticles button={origin.button} progress={wipe} />
      )}
      <div
        aria-hidden
        className="ride-window"
        style={{ maskImage: reveal, WebkitMaskImage: reveal }}
      >
        {!reducedMotion && (
          <>
            <div
              className="ride-model"
              style={{
                opacity: modelOpacity * (origin?.fromButton ? ease(lift, 0, 0.22) : 1),
                transform: liftTransform,
              }}
            >
              {!car && <div className={'ride-shadow ' + method} style={{ opacity: shadow }} />}
              {showPoster && (
                <div className="warp-spell-canvas-wrap" style={{ transform: offset(1) }}>
                  <img alt="" className={'ride-poster ' + method} src={posterUrl(method)} />
                </div>
              )}
            </div>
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
                    <VehicleCanvas method={method} stateRef={stateRef} onReady={markReady} />
                  </Suspense>
                </WebGLErrorBoundary>
              )}
            </div>
          </>
        )}
      </div>
      {!reducedMotion && (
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
