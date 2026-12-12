import { useMemo, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BEACON_FLARE, BEACON_Y, BOX_PIVOT, flight } from './journey';
import type { VehicleAnimationState } from './VehicleModel3D';

// One short exposure of the lantern. Pre-sampling its path makes the trail
// continuous on slower displays and identical when rendered one frame at a time.
function ribbon() {
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const steps = 240;
  const lantern = (t: number) => {
    const { x, y, z, pitch, yaw, bank, size } = flight(t);
    const point = new THREE.Vector3(0, (BEACON_Y - BOX_PIVOT) * size, 0).applyEuler(
      new THREE.Euler(pitch, yaw, bank, 'ZXY')
    );
    return point.add(new THREE.Vector3(x, y, z));
  };
  for (let i = 0; i <= steps; i++) {
    const t = 0.18 + (0.63 * i) / steps,
      center = lantern(t);
    const tangent = lantern(t + 0.001).sub(lantern(t - 0.001));
    const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const w = 0.174 * flight(t).size + 0.009;
    for (const side of [-1, 1]) {
      vertices.push(center.x + side * normal.x * w, center.y + side * normal.y * w, center.z);
      uv.push(t, side, flight(t).pulse);
    }
    const k = i * 2;
    if (i > 0) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  return {
    vertices: new Float32Array(vertices),
    uv: new Float32Array(uv),
    indices: new Uint16Array(indices),
  };
}
export function LanternTrail({ stateRef }: { stateRef: MutableRefObject<VehicleAnimationState> }) {
  const { vertices, uv, indices } = useMemo(ribbon, []);
  const uniforms = useMemo(() => ({ progress: { value: 0 }, flare: { value: BEACON_FLARE } }), []);
  useFrame(() => {
    uniforms.progress.value = stateRef.current.progress;
  });
  return (
    <mesh>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[vertices, 3]} />
        <bufferAttribute attach="attributes-exposure" args={[uv, 3]} />
        <bufferAttribute attach="index" args={[indices, 1]} />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        forceSinglePass
        uniforms={uniforms}
        vertexShader={`
      attribute vec3 exposure;
      varying vec3 point;
      void main(){
        point = exposure;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`}
        fragmentShader={`
      varying vec3 point;
      uniform float progress;
      uniform float flare;
      void main(){
        float t=progress-point.x;
        // A 210 ms exposure. A dim afterimage stays attached to the bulb
        // while the brightest streaks carry only the pulse that emitted them.
        if(t<0. || t>.07) discard;
        float shutter=1.-smoothstep(0.,.07,t);
        float power=shutter*(.33+.67*pow(point.z,.58))*smoothstep(.193,.277,point.x);
        float r=point.y/(.49+.51*shutter);
        float line=exp(-r*r*51.);
        float halo=exp(-r*r*4.8);
        vec3 blue=mix(vec3(.105,.514,1.),vec3(.954,1.,1.),line);
        gl_FragColor=vec4(blue,flare*min(1.,power*(.831*line+.596*halo)));
      }`}
      />
    </mesh>
  );
}
