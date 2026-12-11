/**
 * Master orchestrator for WarpBnB's 3 bespoke 3D teleportation sequences.
 *
 * Renders the chosen vehicle's 3D WebGL scene, drives synchronized procedural
 * Web Audio + diegetic HUD telemetry + listing-specific deadpan status copy,
 * and hands off seamlessly to the destination confirmation background color.
 */
import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, FastForward } from 'lucide-react';
import { getWarpLoadingMessages } from '../../lib/warp-loading-messages';
import { getMuteState, toggleMute } from '../../lib/sound-effects';
import { startWarpAudio, type WarpAudioController } from '../../lib/warp-audio';
import { DeloreanWarpScene } from './DeloreanWarpScene';
import { TardisWarpScene } from './TardisWarpScene';
import { TimeStoneWarpScene } from './TimeStoneWarpScene';
import {
  formatSignedYear,
  parseDestinationTime,
  REDUCED_MOTION_DURATION_MS,
  WARP_DURATION_MS,
  type TeleportationMethodId,
  type WarpSequenceProps,
} from './types';
import './WarpSequenceOverlay.css';

const PRESENT_YEAR = 2026;

const MACHINE_META: Record<
  TeleportationMethodId,
  {
    badge: string;
    accent: string;
    flashColor: string;
    fallbackGradient: string;
  }
> = {
  delorean: {
    badge: 'DMC-12 Flux Transit',
    accent: '#38BDF8',
    flashColor: '#E0F7FF',
    fallbackGradient: 'radial-gradient(circle at 50% 45%, #0c2c52 0%, #030612 72%)',
  },
  tardis: {
    badge: 'TARDIS Type-40 Vortex',
    accent: '#60A5FA',
    flashColor: '#DCEEFF',
    fallbackGradient: 'radial-gradient(circle at 50% 45%, #0a3470 0%, #020817 72%)',
  },
  'time-stone': {
    badge: 'Eye of Agamotto Fold',
    accent: '#34D399',
    flashColor: '#E6FFF4',
    fallbackGradient: 'radial-gradient(circle at 50% 45%, #064e3b 0%, #020b08 72%)',
  },
};

function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class WarpCanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function WarpSequenceOverlay({
  method,
  listingTitle,
  listingDate,
  listingImage,
  guestCount,
  insuranceSelected,
  reducedMotion,
  destinationBgColor,
  onComplete,
}: WarpSequenceProps) {
  const totalDurationMs = reducedMotion ? REDUCED_MOTION_DURATION_MS : WARP_DURATION_MS[method];
  const progressRef = useRef(0);
  const completedRef = useRef(false);
  const audioRef = useRef<WarpAudioController | null>(null);

  const [progress, setProgress] = useState(0);
  const [isMuted, setIsMuted] = useState(() => getMuteState());
  const [webglReady] = useState(() => !reducedMotion && supportsWebGL());

  const parsedDate = useMemo(() => parseDestinationTime(listingDate), [listingDate]);
  const messages = useMemo(() => getWarpLoadingMessages(listingTitle), [listingTitle]);
  const meta = MACHINE_META[method];

  const finishWarp = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    audioRef.current?.stop();
    onComplete();
  }, [onComplete]);

  // Procedural Web Audio lifecycle
  useEffect(() => {
    if (reducedMotion) return;
    const controller = startWarpAudio(method, totalDurationMs, getMuteState());
    audioRef.current = controller;
    return () => {
      controller.stop();
      audioRef.current = null;
    };
  }, [method, totalDurationMs, reducedMotion]);

  // Master rAF clock driving both 60fps 3D scenes (via progressRef) and ~30fps HUD telemetry
  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();
    let lastHudUpdate = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTime) / totalDurationMs);
      progressRef.current = p;

      if (now - lastHudUpdate >= 32 || p >= 1) {
        lastHudUpdate = now;
        setProgress(p);
      }

      if (p >= 1) {
        finishWarp();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [totalDurationMs, finishWarp]);

  // Allow Escape to skip cleanly for accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishWarp();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishWarp]);

  const handleToggleMute = () => {
    const nextMuted = toggleMute();
    setIsMuted(nextMuted);
    audioRef.current?.setMuted(nextMuted);
  };

  // Pick 3 evenly-paced deadpan messages from the listing's set across the flight
  const activeMessageIndex = Math.min(
    Math.min(messages.length - 1, 2),
    Math.floor(progress * Math.min(messages.length, 3)),
  );
  const currentMessage = messages[activeMessageIndex] ?? 'Calibrating arrival window…';

  // Interpolated chronological telemetry values
  const chronoEase = progress < 0.12
    ? 0
    : Math.min(1, Math.pow((progress - 0.12) / 0.72, 1.35));
  const currentYearSigned = PRESENT_YEAR + (parsedDate.signedYear - PRESENT_YEAR) * chronoEase;
  const currentYearDisplay = progress > 0.84
    ? parsedDate.displayLabel
    : formatSignedYear(currentYearSigned);

  // DeLorean specific counters
  const deloreanMph = progress < 0.62
    ? Math.min(88, Math.round(Math.pow(progress / 0.62, 1.25) * 88))
    : 88;
  const fluxGw = Math.min(1.21, 0.14 + Math.pow(Math.min(1, progress / 0.64), 1.4) * 1.07).toFixed(2);

  // TARDIS spatial drift narrowing to 0.00
  const tardisDrift = Math.max(0, (1 - Math.min(1, progress / 0.84)) * 14.2).toFixed(2);
  const tardisPhaseLabel = progress < 0.64
    ? 'IN VORTEX'
    : progress < 0.88
      ? 'MATERIALIZING'
      : 'LOCKED';

  // Time Stone fold status
  const timeStoneState = progress < 0.25
    ? 'UNFURLING SEAL'
    : progress < 0.72
      ? 'SCRUBBING TIMELINE'
      : 'MIRROR LOCK';

  // Arrival convergence flash (peaks cleanly at 0.88 -> 1.0 and cross-dissolves into destinationBgColor)
  const flashOpacity = reducedMotion
    ? Math.max(0, (progress - 0.75) / 0.25)
    : Math.max(0, Math.min(1, (progress - 0.83) / 0.13));
  const destRevealOpacity = Math.max(0, Math.min(1, (progress - 0.90) / 0.10));

  const fallbackVisual = (
    <div className="warp-fallback-bg" style={{ background: meta.fallbackGradient }}>
      <div
        className="warp-fallback-ring"
        style={{
          borderColor: `${meta.accent}55`,
          boxShadow: `0 0 80px ${meta.accent}40`,
          animation: reducedMotion ? 'none' : undefined,
        }}
      />
    </div>
  );

  const sceneProps = {
    progressRef,
    listingTitle,
    listingDate: parsedDate.displayLabel,
    listingImage,
    destinationYear: parsedDate.numericYear,
    isBCE: parsedDate.isBCE,
    destinationBgColor,
  };

  return (
    <motion.div
      className="warp-overlay"
      role="status"
      aria-live="polite"
      aria-label={`Warping to ${listingTitle} via ${meta.badge}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0.15 : 0.35 }}
    >
      {/* 3D WebGL Canvas Layer */}
      <div className="warp-canvas-layer">
        {webglReady ? (
          <WarpCanvasErrorBoundary fallback={fallbackVisual}>
            {method === 'delorean' && <DeloreanWarpScene {...sceneProps} />}
            {method === 'tardis' && <TardisWarpScene {...sceneProps} />}
            {method === 'time-stone' && <TimeStoneWarpScene {...sceneProps} />}
          </WarpCanvasErrorBoundary>
        ) : (
          fallbackVisual
        )}
      </div>

      {/* Subtle framing vignette */}
      <div className="warp-vignette" />

      {/* Diegetic Vehicle HUD Layer */}
      <div className="warp-hud-layer">
        {/* Top Row: Machine Telemetry + Audio/Skip Controls */}
        <div className="warp-top-row">
          {method === 'delorean' && (
            <div className="delorean-circuits">
              <div className="delorean-circuit-cell">
                <span className="delorean-circuit-label">Destination Time</span>
                <span className="delorean-circuit-value delorean-circuit-value--amber">
                  {parsedDate.monthLabel} {parsedDate.dayLabel} {parsedDate.displayLabel}
                </span>
              </div>
              <div className="delorean-circuit-cell">
                <span className="delorean-circuit-label">Present Timeline</span>
                <span className="delorean-circuit-value delorean-circuit-value--green">
                  {currentYearDisplay}
                </span>
              </div>
              <div className="delorean-circuit-cell">
                <span className="delorean-circuit-label">Flux Output</span>
                <span className="delorean-circuit-value delorean-circuit-value--cyan">
                  {fluxGw} GW
                </span>
              </div>
            </div>
          )}

          {method === 'tardis' && (
            <div className="tardis-console-bar">
              <div className="tardis-metric">
                <span className="tardis-metric-label">Status</span>
                <span className="tardis-metric-value">{tardisPhaseLabel}</span>
              </div>
              <div className="tardis-divider" />
              <div className="tardis-metric">
                <span className="tardis-metric-label">Chronal Drift</span>
                <span className="tardis-metric-value">±{tardisDrift} yrs</span>
              </div>
              <div className="tardis-divider" />
              <div className="tardis-metric">
                <span className="tardis-metric-label">Era Lock</span>
                <span className="tardis-metric-value">{currentYearDisplay}</span>
              </div>
            </div>
          )}

          {method === 'time-stone' && (
            <div className="timestone-sigil-bar">
              <div className="tardis-metric">
                <span className="timestone-metric-label">Agamotto</span>
                <span className="timestone-metric-value">{timeStoneState}</span>
              </div>
              <div className="tardis-divider" style={{ background: 'rgba(52, 211, 153, 0.25)' }} />
              <div className="tardis-metric">
                <span className="timestone-metric-label">Timeline</span>
                <span className="timestone-metric-value">{currentYearDisplay}</span>
              </div>
              <div className="tardis-divider" style={{ background: 'rgba(52, 211, 153, 0.25)' }} />
              <div className="tardis-metric">
                <span className="timestone-metric-label">Extraction</span>
                <span className="timestone-metric-value">
                  {insuranceSelected ? 'ACTIVE' : 'WAIVED'}
                </span>
              </div>
            </div>
          )}

          <div className="warp-controls">
            {!reducedMotion && (
              <button
                type="button"
                className="warp-control-btn warp-control-btn--icon"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Unmute warp audio' : 'Mute warp audio'}
                title={isMuted ? 'Unmute audio' : 'Mute audio'}
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
            )}
            <button
              type="button"
              className="warp-control-btn"
              onClick={finishWarp}
              aria-label="Skip warp animation"
            >
              <span>Skip</span>
              <FastForward size={14} />
            </button>
          </div>
        </div>

        {/* Bottom Row: Speedometer (DeLorean) + Deadpan Listing Telemetry */}
        <div className="warp-bottom-bar">
          {method === 'delorean' && (
            <div className="delorean-speed-pod" aria-label={`Speed ${deloreanMph} miles per hour`}>
              <span className="delorean-speed-num">{String(deloreanMph).padStart(2, '0')}</span>
              <span className="delorean-speed-unit">MPH</span>
            </div>
          )}

          <div className="warp-message-stack">
            <div className="warp-destination-pill">
              <span
                className="warp-live-dot"
                style={{ backgroundColor: meta.accent, boxShadow: `0 0 8px ${meta.accent}` }}
              />
              <span>
                {meta.badge} · {listingTitle} · {guestCount} {guestCount === 1 ? 'guest' : 'guests'}
              </span>
            </div>

            <div className="warp-deadpan-message">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={currentMessage}
                  initial={reducedMotion ? false : { opacity: 0, y: 10, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, filter: 'blur(4px)' }}
                  transition={{ duration: reducedMotion ? 0.05 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  {currentMessage}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="warp-progress-track" aria-hidden>
              <div
                className="warp-progress-fill"
                style={{
                  width: `${Math.round(progress * 100)}%`,
                  background: `linear-gradient(90deg, ${meta.accent}, #ffffff)`,
                }}
              />
            </div>
          </div>

          {/* Right spacer on desktop when DeLorean speedometer is shown to keep messages centered */}
          {method === 'delorean' && <div style={{ width: 112, flexShrink: 0 }} className="hidden md:block" />}
        </div>
      </div>

      {/* Arrival Convergence Flash -> Seamless Handoff to Confirmation Backdrop */}
      <div
        className="warp-flash-layer"
        style={{
          backgroundColor: meta.flashColor,
          opacity: flashOpacity,
        }}
      />
      <div
        className="warp-flash-layer"
        style={{
          backgroundColor: destinationBgColor,
          opacity: destRevealOpacity,
        }}
      />
    </motion.div>
  );
}
