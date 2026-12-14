import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { createPortal } from 'react-dom';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { X, Images, Move } from 'lucide-react';
import { WebGLErrorBoundary } from '../warp/WebGLErrorBoundary';
import { LookRig, type LookInput } from './LookRig';
import { getImmersiveScene } from './registry';
import type { SceneProps } from './types';
import './ImmersiveViewer.css';

const lazyScenes = new Map<string, ComponentType<SceneProps>>();

function sceneFor(listingId: string) {
  const def = getImmersiveScene(listingId);
  if (!def) return null;
  let Comp = lazyScenes.get(listingId);
  if (!Comp) {
    Comp = lazy(def.load);
    lazyScenes.set(listingId, Comp);
  }
  return { def, Comp };
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    // Give the first frame a moment to draw before the cover fades.
    const id = window.setTimeout(onReady, 250);
    return () => window.clearTimeout(id);
  }, [onReady]);
  return null;
}

export interface ImmersiveViewerProps {
  listingId: string;
  title: string;
  onClose: () => void;
  onShowPhotos?: () => void;
}

export default function ImmersiveViewer({ listingId, title, onClose, onShowPhotos }: ImmersiveViewerProps) {
  const scene = useMemo(() => sceneFor(listingId), [listingId]);
  const [viewIndex, setViewIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [failReason, setFailReason] = useState('');
  const [touched, setTouched] = useState(false);
  const [supported] = useState(hasWebGL);
  const closeRef = useRef<HTMLButtonElement>(null);
  const input = useRef<LookInput>({ dx: 0, dy: 0, dfov: 0, lastInput: performance.now() });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);

  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );
  const lite = useMemo(
    () =>
      typeof window !== 'undefined' &&
      (window.innerWidth < 900 || !!window.matchMedia?.('(pointer: coarse)').matches),
    [],
  );

  // Lock page scroll and focus the close button while open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const markInput = useCallback(() => {
    input.current.lastInput = performance.now();
    setTouched(true);
  }, []);

  const views = scene?.def.views ?? [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const step = 40;
      if (e.key === 'ArrowLeft') input.current.dx += step;
      else if (e.key === 'ArrowRight') input.current.dx -= step;
      else if (e.key === 'ArrowUp') input.current.dy += step * 0.6;
      else if (e.key === 'ArrowDown') input.current.dy -= step * 0.6;
      else if (e.key === '+' || e.key === '=') input.current.dfov -= 5;
      else if (e.key === '-') input.current.dfov += 5;
      else if (/^[1-9]$/.test(e.key) && Number(e.key) <= views.length) setViewIndex(Number(e.key) - 1);
      else return;
      markInput();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, markInput, views.length]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    markInput();
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current != null) input.current.dfov += (pinch.current - d) * 0.08;
      pinch.current = d;
    } else {
      // Drag the scene: moving the pointer right turns the view left, like a photo sphere.
      input.current.dx += next.x - prev.x;
      input.current.dy += next.y - prev.y;
    }
    input.current.lastInput = performance.now();
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };
  const onWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    input.current.dfov += e.deltaY * 0.02;
    markInput();
  };

  const loadingColor = scene?.def.loadingColor ?? '#111';
  const showFallback = !scene || !supported || failed;

  return createPortal(
    <div className="immersive-viewer" role="dialog" aria-modal="true" aria-label={`3D view of ${title}`} style={{ background: loadingColor }}>
      {!showFallback && scene && (
        <div
          className="immersive-viewer__stage"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
        >
          <WebGLErrorBoundary fallback={null} onError={(err) => {
              setFailReason(err instanceof Error ? err.message : String(err));
              setFailed(true);
            }}>
            <Canvas
              shadows={!lite}
              dpr={lite ? [1, 1.5] : [1, 2]}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
              camera={{ fov: 62, near: 0.05, far: 2000, position: scene.def.views[0].position }}
              onCreated={({ gl }) => {
                gl.toneMapping = THREE.ACESFilmicToneMapping;
                gl.toneMappingExposure = 1;
              }}
            >
              <Suspense fallback={null}>
                <scene.Comp lite={lite} />
                <Ready onReady={() => setReady(true)} />
              </Suspense>
              <LookRig view={views[viewIndex]} input={input} reducedMotion={!!reducedMotion} />
            </Canvas>
          </WebGLErrorBoundary>
        </div>
      )}

      {!showFallback && (
        <div className={`immersive-viewer__cover${ready ? ' is-hidden' : ''}`} style={{ background: loadingColor }} aria-hidden={ready}>
          <div className="immersive-viewer__spinner" />
          <p>Opening the portal…</p>
        </div>
      )}

      {showFallback && (
        <div className="immersive-viewer__fallback">
          <p className="immersive-viewer__fallback-title">This device can’t open the 3D view</p>
          <p className="immersive-viewer__fallback-body">Your browser has 3D graphics turned off or unavailable. The photos show every room.</p>
          <p className="immersive-viewer__fallback-detail">{!supported ? 'WebGL is not available in this browser.' : failReason}</p>
          {onShowPhotos && (
            <button type="button" className="immersive-viewer__pill is-light" onClick={onShowPhotos}>
              View photos
            </button>
          )}
        </div>
      )}

      <div className="immersive-viewer__top">
        <button ref={closeRef} type="button" className="immersive-viewer__icon" aria-label="Close 3D view" onClick={onClose}>
          <X size={20} strokeWidth={2.2} />
        </button>
        <div className="immersive-viewer__title">
          <span className="immersive-viewer__name">{title}</span>
          {scene && <span className="immersive-viewer__caption">{scene.def.caption}</span>}
        </div>
        {onShowPhotos ? (
          <button type="button" className="immersive-viewer__pill" onClick={onShowPhotos}>
            <Images size={16} strokeWidth={2} />
            <span>Photos</span>
          </button>
        ) : (
          <span />
        )}
      </div>

      {!showFallback && views.length > 0 && (
        <div className="immersive-viewer__bottom">
          <div className={`immersive-viewer__hint${touched || !ready ? ' is-hidden' : ''}`} aria-hidden={touched}>
            <Move size={14} strokeWidth={2} />
            <span>Drag to look around</span>
          </div>
          {views.length > 1 && (
            <div className="immersive-viewer__views" role="tablist" aria-label="Places to stand">
              {views.map((v, i) => (
                <button
                  key={v.label}
                  type="button"
                  role="tab"
                  aria-selected={i === viewIndex}
                  className={`immersive-viewer__chip${i === viewIndex ? ' is-active' : ''}`}
                  onClick={() => {
                    setViewIndex(i);
                    markInput();
                  }}
                >
                  {v.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
