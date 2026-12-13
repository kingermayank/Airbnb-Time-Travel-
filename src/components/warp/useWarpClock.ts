import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getMuteState, toggleMute } from '../../lib/sound-effects';
import { startWarpAudio } from '../../lib/warp-audio';
import {
  durationMs,
  ease,
  INTRO_MS,
  LIFT_START_MS,
  portalRadius,
  WIPE_MS,
  ramp,
  RIDES,
} from './journey';
import { REDUCED_MOTION_DURATION_MS, type WarpDesignSpellProps } from './types';
import type { VehicleAnimationState } from './VehicleModel3D';

export type Renderer = 'idle' | 'loading' | 'live' | 'buffering' | 'film' | 'still';

// Let the button dissolve, then lift the thumbnail. Hold its exact first frame
// if necessary. Only start the camera, foley and haptics when the renderer
// can take over, including when WebGL hands off to the fallback sequence.
export function useWarpClock(
  { active, method, reducedMotion, onArrival, onReveal, onComplete }: WarpDesignSpellProps,
  renderer: Renderer
) {
  const [muted, setMuted] = useState(getMuteState);
  const [{ lift, wipe, p }, setClock] = useState({ lift: 0, wipe: 0, p: 0 });
  const stateRef = useRef<VehicleAnimationState>({ progress: 0 });
  const modelRef = useRef<HTMLDivElement>(null);
  const audio = useRef<ReturnType<typeof startWarpAudio> | null>(null);
  const done = useRef(false);
  const current = useRef({ renderer, onComplete, onArrival });
  useLayoutEffect(() => {
    current.current = { renderer, onComplete, onArrival };
  });

  const fallback = reducedMotion || renderer === 'still';
  // Reveal the actual pages underneath the glass without re-rendering the
  // checkout form and its videos on every frame.
  const portal = !fallback && method === 'time-stone';
  const radius = portal ? portalRadius(p) : undefined;
  const reveal = fallback
    ? ease(p, 0.12, 1)
    : portal
      ? ease(p, RIDES[method].reveal, 0.61)
      : ease(p, 0.317, RIDES[method].reveal);
  useLayoutEffect(() => {
    if (active) onReveal(reveal, radius);
  }, [active, onReveal, radius, reveal]);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    audio.current?.stop();
    current.current.onComplete();
  }, []);
  useEffect(() => {
    if (!active) return;
    const start = performance.now();
    // A busy first paint can defer the compositor's default start time.
    // Pin the CSS lift to the same clock as the particles and audio.
    for (const animation of modelRef.current?.getAnimations?.() ?? []) {
      animation.startTime = start;
    }
    setMuted(getMuteState());
    audio.current = reducedMotion ? null : startWarpAudio(method);
    const liftTime = reducedMotion ? 0 : INTRO_MS;
    const duration = durationMs(method);
    let rideStart: number | undefined;
    let arriving = false;
    let tapped = false;
    let id: number;
    function tick(now: number) {
      if (done.current) return;
      const elapsed = now - start;
      const lift = reducedMotion ? 1 : ramp(elapsed, LIFT_START_MS, liftTime);
      const mode = current.current.renderer;
      const fallback = reducedMotion || mode === 'still';
      if (rideStart == null && lift === 1 && (fallback || mode === 'film' || mode === 'live')) {
        rideStart = now;
        if (!fallback) audio.current?.playRide(now);
      }
      const p =
        rideStart == null
          ? 0
          : ramp(now - rideStart, 0, fallback ? REDUCED_MOTION_DURATION_MS : duration);
      stateRef.current.progress = p;
      // Finish the button wipe even if the camera is waiting for its first frame.
      if (rideStart != null || lift < 1) {
        setClock({ lift, wipe: ramp(elapsed, 0, WIPE_MS), p });
      } else {
        setClock(clock => (clock.lift === 1 ? clock : { lift, wipe: 1, p }));
      }
      if (!tapped && !fallback && p >= RIDES[method].tap) {
        tapped = true;
        if (method !== 'tardis' && !getMuteState() && navigator.userActivation?.hasBeenActive)
          navigator.vibrate?.(9);
      }
      if (!arriving && p >= (fallback ? 0 : 0.161)) {
        arriving = true;
        current.current.onArrival();
      }
      if (p >= (fallback ? 1 : RIDES[method].settled)) {
        // Return focus the moment the last pixel clears. Only a natural
        // landing lets the short musical release ring over the usable page.
        if (!fallback) audio.current?.stop(true);
        finish();
      } else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    // RAF may be suspended entirely if the user switches tabs.
    const safety = setTimeout(finish, reducedMotion ? 800 : duration + liftTime + 3000);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(safety);
      audio.current?.stop();
    };
  }, [active, method, reducedMotion, finish]);

  const toggle = () => {
    const next = toggleMute();
    setMuted(next);
    audio.current?.setMuted(next);
  };
  return { lift, wipe, p, radius, stateRef, modelRef, finish, muted, toggle };
}
