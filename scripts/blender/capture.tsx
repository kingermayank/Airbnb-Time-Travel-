// Offline renderer used by bake.py. Sample the live rig on a fixed 30 Hz clock.
import { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import { StudioLighting } from '../../src/components/warp/StudioLighting';
import { VehicleModel3D } from '../../src/components/warp/VehicleModel3D';
import { RIDE_MS, BOX_FOV, CAMERA_DISTANCE } from '../../src/components/warp/journey';
import type { TeleportationMethodId } from '../../src/components/warp/types';

const method = location.search.slice(1) as TeleportationMethodId;
const box = method === 'tardis';
const stateRef = { current: { progress: 0 } };
declare global {
  interface Window {
    capture?: (frame: number) => Promise<string>;
  }
}

let request: { frame: number; resolve: (image: string) => void } | undefined;
export function Scene() {
  useFrame(() => {
    if (request) stateRef.current.progress = request.frame / (RIDE_MS * 0.03);
  }, -1);
  useFrame(({ scene, camera, gl }) => {
    if (request) {
      gl.render(scene, camera);
      request.resolve(gl.domElement.toDataURL('image/webp', 0.965));
      request = undefined;
    } else if (!window.capture) {
      gl.render(scene, camera);
      window.capture = frame =>
        new Promise(resolve => {
          request = { frame, resolve };
        });
    }
  }, 1);
  return (
    <>
      <StudioLighting intensity={1.04} />
      <VehicleModel3D method={method} stateRef={stateRef} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <Canvas
    dpr={1}
    camera={{
      position: box
        ? [0, 0, CAMERA_DISTANCE]
        : method === 'delorean'
          ? [0, 1.36, 6.9]
          : [0, 0, 6.8],
      zoom: method === 'time-stone' ? 0.48 : 1,
      fov: box ? BOX_FOV : 26,
      near: box ? 10 : 0.1,
      far: 50,
    }}
    gl={{
      antialias: true,
      alpha: true,
      toneMapping: ACESFilmicToneMapping,
      toneMappingExposure: 0.98,
    }}
  >
    <Suspense fallback={null}>
      <Scene />
    </Suspense>
  </Canvas>
);
