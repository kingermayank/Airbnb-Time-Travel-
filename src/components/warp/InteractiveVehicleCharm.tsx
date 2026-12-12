import { hasAcceleration } from './rideAssets';
import React, { Suspense, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { playMiniSpellSound } from '../../lib/warp-audio';
import { StudioLighting } from './StudioLighting';
import { VehicleModel3D, type VehicleAnimationState } from './VehicleModel3D';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import {
  VEHICLE_DISPLAY_NAMES,
  VEHICLE_SPELL_HINTS,
  type TeleportationMethodId,
} from './types';
import './WarpDesignSpell.css';

interface InteractiveVehicleCharmProps {
  method: TeleportationMethodId;
  reducedMotion?: boolean;
}

const CHARM_CAMERAS: Record<TeleportationMethodId, { position: [number, number, number]; fov: number; shadowY: number }> = {
  delorean: { position: [0.0, 0.58, 3.38], fov: 36, shadowY: -0.45 },
  tardis: { position: [0.0, 0.44, 3.68], fov: 35, shadowY: -0.78 },
  'time-stone': { position: [0.0, 0.08, 3.48], fov: 36, shadowY: -1.1 },
};

const CHARM_ACTIVE_FEEDBACK: Record<TeleportationMethodId, [string, string]> = {
  delorean: ['Gull-wings open · Click to latch', 'Doors sealed · Headlights ready'],
  tardis: ['Click to pulse lantern & phase', 'Lantern warm · Dematerializing…'],
  'time-stone': ['Click to open the golden iris', 'Eye of Agamotto open · Stone active'],
};

const FALLBACK_IMAGES: Record<TeleportationMethodId, string> = {
  delorean: '/images/vehicles/delorean.png',
  tardis: '/images/vehicles/tardis.png',
  'time-stone': '/images/vehicles/timestone.png',
};

/**
 * Tactile Design Spell 3D miniature perched on BookingConfirmation.
 * Tilts smoothly under cursor with live studio reflections, and triggers a signature
 * playful micro-spell on click (DeLorean doors/headlights, TARDIS lantern/phase, Time Stone iris).
 */
export const InteractiveVehicleCharm: React.FC<InteractiveVehicleCharmProps> = ({
  method,
  reducedMotion = false,
}) => {
  // Defer a software-rendered charm until interaction so it never competes with the landing.
  const [activated, setActivated] = useState(false);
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
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    stateRef.current.pointerX = Math.max(-1, Math.min(1, nx));
    stateRef.current.pointerY = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    stateRef.current.pointerX = 0;
    stateRef.current.pointerY = 0;
  };

  const handleClick = () => {
    if (!reducedMotion) setActivated(true);
    const next = !spellActive;
    setSpellActive(next);
    stateRef.current.spellActive = next;
    stateRef.current.spellPulseCount = (stateRef.current.spellPulseCount ?? 0) + 1;
    playMiniSpellSound(method, next);
  };

  const cam = CHARM_CAMERAS[method];
  const hintLabel = spellActive
    ? CHARM_ACTIVE_FEEDBACK[method][1]
    : VEHICLE_SPELL_HINTS[method];

  const fallbackImg = (
    <img
      src={FALLBACK_IMAGES[method]}
      alt={VEHICLE_DISPLAY_NAMES[method]}
      style={{
        width: '82%',
        height: '82%',
        margin: '9%',
        objectFit: 'contain',
      }}
    />
  );

  return (
    <button
      type="button"
      className="vehicle-charm-card"
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      onClick={handleClick}
      aria-label={`${VEHICLE_DISPLAY_NAMES[method]} interactive 3D miniature. ${hintLabel}`}
    >
      <div className="vehicle-charm-viewport">
        {reducedMotion || (!activated && !hasAcceleration()) ? (
          fallbackImg
        ) : (
          <WebGLErrorBoundary fallback={fallbackImg}>
            <Canvas
              dpr={[1, 2]}
              camera={{ position: cam.position, fov: cam.fov, near: 0.1, far: 30 }}
              gl={{
                antialias: true,
                alpha: true,
                preserveDrawingBuffer: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.06,
              }}
              style={{ background: 'transparent' }}
            >
              <StudioLighting intensity={1.06} />
              <Suspense fallback={null}>
                <VehicleModel3D method={method} stateRef={stateRef} />
              </Suspense>
              <ContactShadows
                position={[0, cam.shadowY, 0]}
                opacity={0.34}
                scale={4.2}
                blur={2.2}
                far={2.6}
                frames={1}
                resolution={128}
              />
            </Canvas>
          </WebGLErrorBoundary>
        )}
      </div>
      <div className="vehicle-charm-meta">
        <span className="vehicle-charm-kicker">Transport Ready</span>
        <span className="vehicle-charm-title">{VEHICLE_DISPLAY_NAMES[method]}</span>
        <span className="vehicle-charm-hint">{hintLabel}</span>
      </div>
    </button>
  );
};
