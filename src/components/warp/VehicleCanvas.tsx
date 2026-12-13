import { Suspense, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { StudioLighting } from './StudioLighting';
import { VehicleModel3D, type VehicleAnimationState } from './VehicleModel3D';
import { VEHICLE_MODEL_PATHS, type TeleportationMethodId } from './types';
import { BOX_FOV, CAMERA_DISTANCE, fit } from './journey';

const CAMERA_CONFIG: Record<
  TeleportationMethodId,
  { position: [number, number, number]; fov: number }
> = {
  delorean: { position: [0.0, 1.36, 6.9], fov: 26 },
  tardis: { position: [0.0, 0, CAMERA_DISTANCE], fov: BOX_FOV },
  'time-stone': { position: [0.0, 0, 6.8], fov: 26 },
};

function Ride({ method, stateRef, onReady }: RideProps) {
  const warmup = useRef({ frames: 0, start: 0 });
  useFrame(({ camera, invalidate }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const zoom = fit(method, cam.aspect, stateRef.current.progress);
    if (cam.zoom !== zoom) {
      cam.zoom = zoom;
      cam.updateProjectionMatrix();
    }
    // Ignore shader compilation. Time two subsequent frames before going
    // idle so slow GPUs can use the same shot rendered offline at 30 fps.
    const probe = warmup.current;
    if (probe.frames >= 4) return;
    probe.frames++;
    if (probe.frames === 2) probe.start = performance.now();
    if (probe.frames < 4) invalidate();
    else onReady(performance.now() - probe.start > 100);
  }, -1);
  return (
    <>
      <StudioLighting intensity={1.04} />
      <VehicleModel3D method={method} stateRef={stateRef} />
    </>
  );
}

type Props = {
  method: TeleportationMethodId;
  stateRef: MutableRefObject<VehicleAnimationState>;
};
type RideProps = Props & { onReady: (slow: boolean) => void };
// This is the only checkout import that brings in Three.js. The poster and
// film path remain usable while it loads, or without a WebGL device.
export default function VehicleCanvas({
  method,
  stateRef,
  onReady,
  playing,
}: RideProps & { playing: boolean }) {
  const camera = CAMERA_CONFIG[method];
  return (
    <Canvas
      frameloop={playing ? 'always' : 'demand'}
      dpr={[0.5, Math.min(1.5, Math.sqrt(2_000_000 / (window.innerWidth * window.innerHeight)))]}
      camera={{ ...camera, near: method === 'tardis' ? 10 : 0.1, far: 50 }}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.98,
      }}
    >
      <Suspense fallback={null}>
        <Ride method={method} stateRef={stateRef} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}

VehicleCanvas.preload = (method: TeleportationMethodId) =>
  useGLTF.preload(VEHICLE_MODEL_PATHS[method]);
