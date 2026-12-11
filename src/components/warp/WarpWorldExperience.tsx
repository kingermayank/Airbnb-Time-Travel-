/**
 * Full 3-Act Photorealistic Teleportation & Living 3D Arrival World Experience.
 *
 * Keeps the user inside a single unbroken WebGL cinema scene:
 *  - Act I & II: Photorealistic 3D depth-displaced vehicle departure -> optical spacetime breach
 *  - Act III:    Arrives INSIDE the booked listing's exact photograph transformed into a living,
 *                interactive 3D depth-reconstructed world with dynamic era lighting, ambient audio,
 *                clickable 3D world field-notes, in-character host transmission, instant vehicle
 *                switching, Cinema Mode, and a working Emergency Extraction mechanic.
 */
import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  FastForward,
  RotateCcw,
  Share2,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getWarpLoadingMessages } from '../../lib/warp-loading-messages';
import {
  buildHostArrivalMessage,
  getEraWorldProfile,
  getListingDepthMapUrl,
  type WorldHotspot,
} from '../../lib/era-worlds';
import { getMuteState, toggleMute } from '../../lib/sound-effects';
import { startEraAmbience, startWarpAudio, type WarpAudioController } from '../../lib/warp-audio';
import { PhotorealisticWarpCanvas } from './PhotorealisticWarpCanvas';
import {
  formatSignedYear,
  parseDestinationTime,
  type TeleportationMethodId,
} from './types';
import './WarpWorldExperience.css';

const TRANSIT_DURATION_MS = 5200;
const PRESENT_YEAR = 2026;

const VEHICLE_LABELS: Record<TeleportationMethodId, string> = {
  delorean: 'DeLorean DMC-12',
  tardis: 'TARDIS Unit',
  'time-stone': 'Time Stone',
};

const VEHICLE_FULL_NAMES: Record<TeleportationMethodId, string> = {
  delorean: 'Back to the Future DeLorean',
  tardis: 'TARDIS Unit',
  'time-stone': "Doctor Strange's Time Stone",
};

export interface WarpWorldExperienceProps {
  initialMethod: TeleportationMethodId;
  listingTitle: string;
  listingDate: string;
  listingImage: string;
  guestCount: number;
  totalPriceDisplay: string;
  insuranceSelected: boolean;
  queuePosition: number | null;
  reducedMotion: boolean;
  onShareClick: () => void;
  onReturnHome: () => void;
  onBackToCheckout: () => void;
  /** Called once transit reaches Act III so parent can mark booking confirmed */
  onArrived?: () => void;
}

class CanvasFallbackBoundary extends Component<
  { imageUrl: string; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundImage: `url(${this.props.imageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      );
    }
    return this.props.children;
  }
}

export function WarpWorldExperience({
  initialMethod,
  listingTitle,
  listingDate,
  listingImage,
  guestCount,
  totalPriceDisplay,
  insuranceSelected,
  queuePosition,
  reducedMotion,
  onShareClick,
  onReturnHome,
  onBackToCheckout,
  onArrived,
}: WarpWorldExperienceProps) {
  const [method, setMethod] = useState<TeleportationMethodId>(initialMethod);
  const [runId, setRunId] = useState(0);
  const [phase, setPhase] = useState<'warping' | 'arrived'>(() => (reducedMotion ? 'arrived' : 'warping'));
  const [hudProgress, setHudProgress] = useState(() => (reducedMotion ? 1 : 0));
  const [isMuted, setIsMuted] = useState(() => getMuteState());
  const [cinemaMode, setCinemaMode] = useState(false);
  const [showExploreHint, setShowExploreHint] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState<WorldHotspot | null>(null);
  const [extractionFeedback, setExtractionFeedback] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [hotspotOffset, setHotspotOffset] = useState({ x: 0, y: 0 });

  // Live 60fps refs consumed directly by Three.js useFrame without causing React re-renders
  const warpProgressRef = useRef(reducedMotion ? 1 : 0);
  const lookTargetRef = useRef({ x: 0, y: 0 });
  const zoomTargetRef = useRef(0);
  const extractionGlitchRef = useRef(0);
  const dragStateRef = useRef<{ active: boolean; startX: number; startY: number; baseX: number; baseY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  });

  const warpAudioRef = useRef<WarpAudioController | null>(null);
  const ambienceAudioRef = useRef<WarpAudioController | null>(null);
  const arrivedNotifiedRef = useRef(false);
  const onArrivedRef = useRef(onArrived);
  onArrivedRef.current = onArrived;

  const eraProfile = useMemo(() => getEraWorldProfile(listingTitle), [listingTitle]);
  const depthMapUrl = useMemo(() => getListingDepthMapUrl(listingTitle), [listingTitle]);
  const parsedDate = useMemo(() => parseDestinationTime(listingDate), [listingDate]);
  const loadingMessages = useMemo(() => getWarpLoadingMessages(listingTitle), [listingTitle]);

  const hostTransmission = useMemo(
    () => buildHostArrivalMessage(eraProfile, method, guestCount, insuranceSelected),
    [eraProfile, method, guestCount, insuranceSelected],
  );

  // Trigger Act I -> Act II -> Act III clock whenever runId or method changes
  useEffect(() => {
    if (reducedMotion) {
      warpProgressRef.current = 1;
      setHudProgress(1);
      setPhase('arrived');
      if (!arrivedNotifiedRef.current) {
        arrivedNotifiedRef.current = true;
        onArrivedRef.current?.();
      }
      return;
    }

    setPhase('warping');
    setActiveHotspot(null);
    setExtractionFeedback(null);
    warpProgressRef.current = 0;
    setHudProgress(0);
    zoomTargetRef.current = 0;

    // Start bespoke vehicle departure & breach synth
    ambienceAudioRef.current?.stop();
    ambienceAudioRef.current = null;
    warpAudioRef.current?.stop();
    warpAudioRef.current = startWarpAudio(method, TRANSIT_DURATION_MS, getMuteState());

    let rafId = 0;
    const start = performance.now();
    let lastHudTick = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / TRANSIT_DURATION_MS);
      warpProgressRef.current = p;

      if (now - lastHudTick >= 32 || p >= 1) {
        lastHudTick = now;
        setHudProgress(p);
      }

      if (p >= 1) {
        setPhase('arrived');
        if (!arrivedNotifiedRef.current) {
          arrivedNotifiedRef.current = true;
          onArrivedRef.current?.();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      warpAudioRef.current?.stop();
      warpAudioRef.current = null;
    };
  }, [method, runId, reducedMotion]);

  // Start subtle era ambient soundscape upon arrival
  useEffect(() => {
    if (phase !== 'arrived' || reducedMotion) return;
    const amb = startEraAmbience(eraProfile.ambience, getMuteState());
    ambienceAudioRef.current = amb;
    return () => {
      amb.stop();
      ambienceAudioRef.current = null;
    };
  }, [phase, eraProfile.ambience, reducedMotion]);

  // Auto-hide explore hint after 4.5s
  useEffect(() => {
    if (phase !== 'arrived' || !showExploreHint) return;
    const timer = window.setTimeout(() => setShowExploreHint(false), 4500);
    return () => window.clearTimeout(timer);
  }, [phase, showExploreHint]);

  // Keyboard shortcuts: Esc exits hotspot or skips warp; C toggles cinema mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (phase === 'warping') {
          warpProgressRef.current = 1;
          setHudProgress(1);
          setPhase('arrived');
          warpAudioRef.current?.stop();
          if (!arrivedNotifiedRef.current) {
            arrivedNotifiedRef.current = true;
            onArrived?.();
          }
        } else if (activeHotspot) {
          setActiveHotspot(null);
          zoomTargetRef.current = 0;
        } else if (cinemaMode) {
          setCinemaMode(false);
        }
      } else if ((e.key === 'c' || e.key === 'C') && phase === 'arrived') {
        setCinemaMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, activeHotspot, cinemaMode, onArrived]);

  const handleSkipWarp = useCallback(() => {
    warpProgressRef.current = 1;
    setHudProgress(1);
    setPhase('arrived');
    warpAudioRef.current?.stop();
    if (!arrivedNotifiedRef.current) {
      arrivedNotifiedRef.current = true;
      onArrived?.();
    }
  }, [onArrived]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = toggleMute();
    setIsMuted(nextMuted);
    warpAudioRef.current?.setMuted(nextMuted);
    ambienceAudioRef.current?.setMuted(nextMuted);
  }, []);

  const handleReplayWarp = useCallback((nextMethod?: TeleportationMethodId) => {
    if (nextMethod && nextMethod !== method) {
      setMethod(nextMethod);
    }
    setCinemaMode(false);
    setShowExploreHint(true);
    setRunId((n) => n + 1);
  }, [method]);

  // Interactive 3D look-around via mouse move / pointer drag / wheel dolly zoom
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (phase !== 'arrived' || isExtracting) return;

      const rect = e.currentTarget.getBoundingClientRect();
      if (dragStateRef.current.active) {
        const dx = (e.clientX - dragStateRef.current.startX) / (rect.width * 0.45);
        const dy = (e.clientY - dragStateRef.current.startY) / (rect.height * 0.45);
        const nx = Math.max(-1, Math.min(1, dragStateRef.current.baseX + dx));
        const ny = Math.max(-1, Math.min(1, dragStateRef.current.baseY + dy));
        lookTargetRef.current = { x: nx, y: ny };
        setHotspotOffset({ x: -nx * 18, y: -ny * 12 });
        return;
      }

      if (e.pointerType === 'mouse' && !activeHotspot) {
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 1.5;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 1.3;
        const cx = Math.max(-1, Math.min(1, nx));
        const cy = Math.max(-1, Math.min(1, ny));
        lookTargetRef.current = { x: cx, y: cy };
        setHotspotOffset({ x: -cx * 16, y: -cy * 10 });
        if (showExploreHint && (Math.abs(cx) > 0.25 || Math.abs(cy) > 0.25)) {
          setShowExploreHint(false);
        }
      }
    },
    [phase, isExtracting, activeHotspot, showExploreHint],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (phase !== 'arrived') return;
      // Ignore clicks on UI buttons/cards
      if ((e.target as HTMLElement).closest('button, a, .warp-boarding-pass, .warp-host-transmission, .warp-hotspot-card')) {
        return;
      }
      dragStateRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        baseX: lookTargetRef.current.x,
        baseY: lookTargetRef.current.y,
      };
      if (activeHotspot) {
        setActiveHotspot(null);
        zoomTargetRef.current = 0;
      }
    },
    [phase, activeHotspot],
  );

  const handlePointerUp = useCallback(() => {
    dragStateRef.current.active = false;
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (phase !== 'arrived') return;
      const next = Math.max(0, Math.min(1, zoomTargetRef.current - e.deltaY * 0.0012));
      zoomTargetRef.current = next;
    },
    [phase],
  );

  const handleSelectHotspot = useCallback((spot: WorldHotspot) => {
    setActiveHotspot((prev) => {
      if (prev?.id === spot.id) {
        zoomTargetRef.current = 0;
        return null;
      }
      const nx = Math.max(-0.85, Math.min(0.85, (spot.u - 0.5) * 1.6));
      const ny = Math.max(-0.85, Math.min(0.85, (spot.v - 0.5) * 1.4));
      lookTargetRef.current = { x: nx, y: ny };
      zoomTargetRef.current = 0.65;
      setShowExploreHint(false);
      return spot;
    });
  }, []);

  const handleEmergencyExtraction = useCallback(() => {
    if (isExtracting) return;
    if (!insuranceSelected) {
      setExtractionFeedback(eraProfile.extractionDenied);
      return;
    }

    // Insured extraction! Trigger glitch-recall back to present day
    setIsExtracting(true);
    setExtractionFeedback('Emergency Extraction tether engaged — pulling you back to 2026 CE…');
    ambienceAudioRef.current?.stop();

    const start = performance.now();
    const duration = 1150;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      extractionGlitchRef.current = p;
      if (p >= 1) {
        onBackToCheckout();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [isExtracting, insuranceSelected, eraProfile.extractionDenied, onBackToCheckout]);

  // Transit telemetry values
  const chronoEase = hudProgress < 0.12 ? 0 : Math.min(1, Math.pow((hudProgress - 0.12) / 0.68, 1.35));
  const liveYearDisplay =
    hudProgress > 0.80
      ? parsedDate.displayLabel
      : formatSignedYear(PRESENT_YEAR + (parsedDate.signedYear - PRESENT_YEAR) * chronoEase);

  const deloreanMph = hudProgress < 0.54 ? Math.min(88, Math.round(Math.pow(hudProgress / 0.54, 1.2) * 88)) : 88;
  const fluxGw = Math.min(1.21, 0.18 + Math.pow(Math.min(1, hudProgress / 0.54), 1.3) * 1.03).toFixed(2);
  const tardisDrift = Math.max(0, (1 - Math.min(1, hudProgress / 0.78)) * 11.8).toFixed(2);

  const activeMessage =
    loadingMessages[Math.min(Math.min(loadingMessages.length - 1, 2), Math.floor(hudProgress * 3))] ??
    'Calibrating temporal arrival window…';

  const isWarping = phase === 'warping';

  return (
    <motion.div
      className="warp-world-root"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* Unified 3-Act Photorealistic 3D Depth & Optical Breach WebGL Canvas */}
      <div className="warp-world-canvas">
        <CanvasFallbackBoundary imageUrl={listingImage}>
          <PhotorealisticWarpCanvas
            method={method}
            listingImage={listingImage}
            listingDepthMap={depthMapUrl}
            eraProfile={eraProfile}
            warpProgressRef={warpProgressRef}
            isArrived={!isWarping}
            lookTargetRef={lookTargetRef}
            zoomTargetRef={zoomTargetRef}
            extractionGlitchRef={extractionGlitchRef}
          />
        </CanvasFallbackBoundary>
      </div>

      {/* Tasteful cinema gradient scrims (hidden in Cinema Mode) */}
      {!cinemaMode && (
        <>
          <div className="warp-world-scrim-top" />
          <div className="warp-world-scrim-bottom" />
        </>
      )}

      {/* Retractable cinema letterbox bars */}
      <div
        className="warp-letterbox-bar warp-letterbox-bar--top"
        style={{ height: isWarping ? 26 : 0 }}
      />
      <div
        className="warp-letterbox-bar warp-letterbox-bar--bottom"
        style={{ height: isWarping ? 26 : 0 }}
      />

      {/* Interactive 3D World Field-Note Hotspots (Act III, hidden in Cinema Mode) */}
      <AnimatePresence>
        {!isWarping && !cinemaMode && (
          <motion.div
            className="warp-hotspots-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
          >
            {eraProfile.hotspots.map((spot) => {
              const isOpen = activeHotspot?.id === spot.id;
              return (
                <div
                  key={spot.id}
                  className="warp-hotspot-anchor"
                  style={{
                    left: `calc(${spot.u * 100}% + ${hotspotOffset.x}px)`,
                    top: `calc(${spot.v * 100}% + ${hotspotOffset.y}px)`,
                    transition: 'left 120ms linear, top 120ms linear',
                  }}
                >
                  <button
                    type="button"
                    className={`warp-hotspot-pin ${isOpen ? 'warp-hotspot-pin--active' : ''}`}
                    onClick={() => handleSelectHotspot(spot)}
                    aria-label={`Inspect ${spot.label}`}
                    aria-expanded={isOpen}
                  >
                    <span className="warp-hotspot-pulse" />
                    <span
                      className="warp-hotspot-core"
                      style={{ backgroundColor: isOpen ? eraProfile.accentHex : '#ffffff' }}
                    />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        className="warp-hotspot-card"
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div className="warp-hotspot-tag" style={{ color: eraProfile.accentHex }}>
                            {spot.tag}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveHotspot(null);
                              zoomTargetRef.current = 0;
                            }}
                            aria-label="Close field note"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'rgba(255,255,255,0.6)',
                              cursor: 'pointer',
                              padding: 0,
                              lineHeight: 0,
                            }}
                          >
                            <X size={14} />
                          </button>
                        </div>
                        <div className="warp-hotspot-title">{spot.label}</div>
                        <div className="warp-hotspot-detail">{spot.detail}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main UI Layer */}
      <div className="warp-ui-layer">
        {/* Top Header Bar */}
        <div className="warp-header-bar">
          {isWarping ? (
            <div className="warp-transit-telemetry">
              <div className="warp-telemetry-pair">
                <span className="warp-telemetry-k">Timeline</span>
                <span className="warp-telemetry-v">{liveYearDisplay}</span>
              </div>
              <div className="warp-telemetry-sep" />
              {method === 'delorean' && (
                <>
                  <div className="warp-telemetry-pair">
                    <span className="warp-telemetry-k">Velocity</span>
                    <span className="warp-telemetry-v">{String(deloreanMph).padStart(2, '0')} MPH</span>
                  </div>
                  <div className="warp-telemetry-sep" />
                  <div className="warp-telemetry-pair">
                    <span className="warp-telemetry-k">Flux</span>
                    <span className="warp-telemetry-v">{fluxGw} GW</span>
                  </div>
                </>
              )}
              {method === 'tardis' && (
                <div className="warp-telemetry-pair">
                  <span className="warp-telemetry-k">Spatial Drift</span>
                  <span className="warp-telemetry-v">±{tardisDrift} yrs</span>
                </div>
              )}
              {method === 'time-stone' && (
                <div className="warp-telemetry-pair">
                  <span className="warp-telemetry-k">Agamotto</span>
                  <span className="warp-telemetry-v">
                    {hudProgress < 0.55 ? 'FOLDING SPACE' : 'LOCKED'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {!cinemaMode && (
                <button
                  type="button"
                  className="warp-btn"
                  onClick={onReturnHome}
                  aria-label="Back to WarpBnB"
                >
                  <ArrowLeft size={15} />
                  <span>WarpBnB</span>
                </button>
              )}
            </div>
          )}

          {/* Center Machine Switcher (Arrived State — switch vehicles & re-warp in 1 click!) */}
          {!isWarping && !cinemaMode && (
            <div className="warp-machine-switcher" role="group" aria-label="Switch teleportation machine">
              {(['delorean', 'tardis', 'time-stone'] as TeleportationMethodId[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`warp-machine-tab ${method === m ? 'warp-machine-tab--active' : ''}`}
                  onClick={() => handleReplayWarp(m)}
                >
                  {VEHICLE_LABELS[m]}
                </button>
              ))}
            </div>
          )}

          {/* Right Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!reducedMotion && (
              <button
                type="button"
                className="warp-btn warp-btn--icon"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                title={isMuted ? 'Unmute audio' : 'Mute audio'}
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
            )}

            {isWarping ? (
              <button
                type="button"
                className="warp-btn"
                onClick={handleSkipWarp}
                aria-label="Skip warp sequence"
              >
                <span>Skip</span>
                <FastForward size={14} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="warp-btn"
                  onClick={() => handleReplayWarp()}
                  aria-label="Replay warp sequence"
                >
                  <RotateCcw size={14} />
                  <span>Replay warp</span>
                </button>
                <button
                  type="button"
                  className="warp-btn warp-btn--icon"
                  onClick={() => setCinemaMode((prev) => !prev)}
                  aria-label={cinemaMode ? 'Show arrival HUD' : 'Pure 3D Cinema View'}
                  title={cinemaMode ? 'Show HUD (C)' : 'Pure 3D View (C)'}
                >
                  {cinemaMode ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Gentle 3D Exploration Hint */}
        <AnimatePresence>
          {!isWarping && !cinemaMode && showExploreHint && (
            <motion.div
              className="warp-explore-hint"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35 }}
            >
              Move pointer to explore in 3D · Click glowing pins to inspect · Scroll to dolly
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Region: Transit Caption OR Living Arrival World Deck */}
        {isWarping ? (
          <div className="warp-transit-footer">
            <div className="warp-transit-caption">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeMessage}
                  initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
                  transition={{ duration: 0.28 }}
                >
                  {activeMessage}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="warp-transit-bar">
              <div
                className="warp-transit-bar-fill"
                style={{
                  width: `${Math.round(hudProgress * 100)}%`,
                  background: `linear-gradient(90deg, ${eraProfile.accentHex}, #ffffff)`,
                }}
              />
            </div>
          </div>
        ) : (
          <AnimatePresence>
            {!cinemaMode && (
              <motion.div
                className="warp-arrival-deck"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* Left: Era Coordinates, Title, & In-Character Host Transmission */}
                <div className="warp-story-column">
                  <div className="warp-era-eyebrow">
                    <span
                      className="warp-era-dot"
                      style={{
                        backgroundColor: eraProfile.accentHex,
                        boxShadow: `0 0 10px ${eraProfile.accentHex}`,
                      }}
                    />
                    <span>ARRIVED · {eraProfile.eraTag}</span>
                  </div>

                  <h1 className="warp-arrival-title">{listingTitle}</h1>

                  <div className="warp-host-transmission">
                    <div className="warp-host-header">
                      <span>Incoming Host Dispatch · {eraProfile.hostSpeaker}</span>
                      <span style={{ opacity: 0.65 }}>{eraProfile.coordinates}</span>
                    </div>
                    <p className="warp-host-quote">“{hostTransmission}”</p>
                  </div>
                </div>

                {/* Right: Compact Temporal Boarding Pass */}
                <aside className="warp-boarding-pass" aria-label="Temporal boarding pass">
                  <div className="warp-pass-top">
                    <div>
                      <div className="warp-pass-status">Arrival window secured</div>
                      <div className="warp-pass-queue">
                        {queuePosition != null && queuePosition > 0
                          ? `You’re #${queuePosition} on the temporal waiting list`
                          : 'Coordinates synced with your host'}
                      </div>
                    </div>
                  </div>

                  <div className="warp-pass-grid">
                    <div className="warp-pass-cell">
                      <span className="warp-pass-label">Era</span>
                      <span className="warp-pass-value">{parsedDate.displayLabel}</span>
                    </div>
                    <div className="warp-pass-cell">
                      <span className="warp-pass-label">Travelers</span>
                      <span className="warp-pass-value">
                        {guestCount} {guestCount === 1 ? 'guest' : 'guests'}
                      </span>
                    </div>
                    <div className="warp-pass-cell">
                      <span className="warp-pass-label">Transit</span>
                      <span className="warp-pass-value">{VEHICLE_FULL_NAMES[method]}</span>
                    </div>
                    <div className="warp-pass-cell">
                      <span className="warp-pass-label">Total</span>
                      <span className="warp-pass-value">{totalPriceDisplay}</span>
                    </div>
                  </div>

                  <AnimatePresence>
                    {extractionFeedback && (
                      <motion.div
                        className="warp-extraction-toast"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        {extractionFeedback}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="warp-pass-actions">
                    <button
                      type="button"
                      className="warp-btn warp-btn--primary"
                      onClick={onShareClick}
                    >
                      <Share2 size={14} />
                      <span>Share</span>
                    </button>
                    <button
                      type="button"
                      className="warp-btn warp-btn--danger"
                      onClick={handleEmergencyExtraction}
                      disabled={isExtracting}
                      title={
                        insuranceSelected
                          ? 'Emergency Extraction Insurance active — trigger immediate recall'
                          : 'Emergency Extraction Insurance was not added'
                      }
                    >
                      <ShieldAlert size={14} />
                      <span>{isExtracting ? 'Extracting…' : 'Extract'}</span>
                    </button>
                  </div>
                </aside>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </motion.div>
  );
}
