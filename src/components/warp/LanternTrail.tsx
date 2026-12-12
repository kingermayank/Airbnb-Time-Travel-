import { useMemo, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { flight } from './journey';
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
    const point = new THREE.Vector3(0, 0.794 * size, 0).applyEuler(
      new THREE.Euler(pitch, yaw, bank, 'ZXY')
    );
    return point.add(new THREE.Vector3(x, y, z));
  };
  for (let i = 0; i <= steps; i++) {
    const t = 0.18 + (0.63 * i) / steps,
      center = lantern(t);
    const tangent = lantern(t + 0.001).sub(lantern(t - 0.001));
    const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const w = 0.127 * flight(t).size + 0.014;
    for (const side of [-1, 1]) {
      vertices.push(center.x + side * normal.x * w, center.y + side * normal.y * w, center.z);
      uv.push(t, side);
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
  const uniforms = useMemo(() => ({ progress: { value: 0 } }), []);
  useFrame(() => {
    uniforms.progress.value = stateRef.current.progress;
  });
  return (
    <mesh>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[vertices, 3]} />
        <bufferAttribute attach="attributes-uv" args={[uv, 2]} />
        <bufferAttribute attach="index" args={[indices, 1]} />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        forceSinglePass
        uniforms={uniforms}
        vertexShader={`
      varying vec2 point;
      void main(){
        point = uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`}
        fragmentShader={`
      varying vec2 point;
      uniform float progress;
      void main(){
        float t=progress-point.x;
        if(t<0. || t>.247) discard;
        float power=(1.-smoothstep(.005,.247,t))*smoothstep(.18,.335,point.x)*(1.-smoothstep(.71,.812,progress));
        float line=exp(-point.y*point.y*65.);
        float halo=exp(-point.y*point.y*4.);
        gl_FragColor=vec4(mix(vec3(.964,.586,.176),vec3(1.,.995,.87),line),power*(.61*line+.303*halo));
      }`}
      />
    </mesh>
  );
}
