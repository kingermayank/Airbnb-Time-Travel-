import { VehicleCanvas, hasAcceleration } from './rideAssets';
import React, { Suspense, useRef, useState } from 'react';
import { playMiniSpellSound } from '../../lib/warp-audio';
import type { VehicleAnimationState } from './VehicleModel3D';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import {
  VEHICLE_ART,
  VEHICLE_DISPLAY_NAMES,
  VEHICLE_SPELL_HINTS,
  type TeleportationMethodId,
} from './types';
import './WarpDesignSpell.css';

interface InteractiveVehicleCharmProps {
  method: TeleportationMethodId;
  reducedMotion?: boolean;
  deferred?: boolean;
}

const CHARM_ACTIVE_FEEDBACK: Record<TeleportationMethodId, string> = {
  delorean: 'Reopen the gull-wings',
  tardis: 'Pulse the lantern again',
  'time-stone': 'Close the golden iris',
};

// With no hardware renderer we can still play the original hover clip on tap.
export const InteractiveVehicleCharm: React.FC<InteractiveVehicleCharmProps> = ({
  method,
  reducedMotion = false,
  deferred = false,
}) => {
  const art = VEHICLE_ART[method];
  const [failed, setFailed] = useState(false);
  const preview = useRef<HTMLVideoElement>(null);
  const live = !reducedMotion && !failed && hasAcceleration();
  const [spellActive, setSpellActive] = useState(false);
  const stateRef = useRef<VehicleAnimationState>({
    progress: 0,
    interactive: true,
    pointerX: 0,
    pointerY: 0,
    spellActive: false,
    spellPulseCount: 0,
  });

  const handlePointerMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!live) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    stateRef.current.pointerX = Math.max(-1, Math.min(1, nx));
    stateRef.current.pointerY = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    if (!live) return;
    stateRef.current.pointerX = 0;
    stateRef.current.pointerY = 0;
  };

  const handleClick = () => {
    if (reducedMotion) return;
    const clip = preview.current;
    if (clip) {
      clip.currentTime = 0;
      void clip.play().catch(() => {});
      playMiniSpellSound(method, true);
      return;
    }
    const next = !spellActive;
    setSpellActive(next);
    stateRef.current.spellActive = next;
    stateRef.current.spellPulseCount = (stateRef.current.spellPulseCount ?? 0) + 1;
    playMiniSpellSound(method, next);
  };

  const hintLabel = !live
    ? 'Play preview'
    : spellActive
      ? CHARM_ACTIVE_FEEDBACK[method]
      : VEHICLE_SPELL_HINTS[method];

  const fallbackImg = <img src={art.icon} alt={VEHICLE_DISPLAY_NAMES[method]} />;

  return (
    <button
      disabled={reducedMotion}
      type="button"
      className="vehicle-charm-card"
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      onClick={handleClick}
      aria-label={
        reducedMotion
          ? VEHICLE_DISPLAY_NAMES[method]
          : `${VEHICLE_DISPLAY_NAMES[method]}. ${hintLabel}`
      }
    >
      <span className="vehicle-charm-viewport">
        {reducedMotion || deferred ? (
          fallbackImg
        ) : !live ? (
          <video
            ref={preview}
            poster={art.icon}
            src={art.video}
            muted
            playsInline
            preload="none"
            aria-hidden
            onEnded={e => {
              e.currentTarget.currentTime = 0;
            }}
          />
        ) : (
          <WebGLErrorBoundary fallback={fallbackImg} onError={() => setFailed(true)}>
            <Suspense fallback={fallbackImg}>
              <VehicleCanvas kind="charm" method={method} stateRef={stateRef} />
            </Suspense>
          </WebGLErrorBoundary>
        )}
      </span>
      <span className="vehicle-charm-meta">
        <span className="vehicle-charm-kicker">Transport Ready</span>
        <span className="vehicle-charm-title">{VEHICLE_DISPLAY_NAMES[method]}</span>
        {!reducedMotion && <span className="vehicle-charm-hint">{hintLabel}</span>}
      </span>
    </button>
  );
};
