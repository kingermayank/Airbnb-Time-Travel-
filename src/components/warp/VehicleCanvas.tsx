import { Suspense, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, useGLTF } from '@react-three/drei';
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
  const frames = useRef(0);
  useFrame(({ camera }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const zoom = fit(method, cam.aspect, stateRef.current.progress);
    if (cam.zoom !== zoom) {
      cam.zoom = zoom;
      cam.updateProjectionMatrix();
    }
    if (++frames.current === 2) onReady();
  }, -1);
  return (
    <>
      <StudioLighting intensity={1.04} />
      <VehicleModel3D method={method} stateRef={stateRef} />
    </>
  );
}

const CHARM_CAMERAS: Record<
  TeleportationMethodId,
  { position: [number, number, number]; fov: number; shadowY: number }
> = {
  delorean: { position: [0.0, 0.58, 3.38], fov: 36, shadowY: -0.45 },
  tardis: { position: [0.0, 0.44, 3.68], fov: 35, shadowY: -0.78 },
  'time-stone': { position: [0.0, 0.08, 3.48], fov: 36, shadowY: -1.1 },
};

type Props = {
  method: TeleportationMethodId;
  stateRef: MutableRefObject<VehicleAnimationState>;
};
type RideProps = Props & { onReady: () => void };
type CanvasProps = (RideProps & { kind: 'ride' }) | (Props & { kind: 'charm' });

// This is the only checkout import that brings in Three.js. The poster and
// film path remain usable while it loads, or without a WebGL device.
export default function VehicleCanvas(props: CanvasProps) {
  const { method, stateRef } = props;
  if (props.kind === 'charm') {
    const cam = CHARM_CAMERAS[method];
    return (
      <Canvas
        dpr={[1, 2]}
        camera={{ position: cam.position, fov: cam.fov, near: 0.1, far: 30 }}
        gl={{
          antialias: true,
          alpha: true,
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
    );
  }
  const camera = CAMERA_CONFIG[method];
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ ...camera, near: method === 'tardis' ? 10 : 0.1, far: 50 }}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.98,
      }}
    >
      <Suspense fallback={null}>
        <Ride method={method} stateRef={stateRef} onReady={props.onReady} />
      </Suspense>
    </Canvas>
  );
}

VehicleCanvas.preload = (method: TeleportationMethodId) =>
  useGLTF.preload(VEHICLE_MODEL_PATHS[method]);
