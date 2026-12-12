import { useMemo, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { ease } from './journey';
import type { VehicleAnimationState } from './VehicleModel3D';

// The contact patch shares the car's ground plane, including when the camera
// changes sides. Keep the hot exhaust bounce on the ground behind the axle.
export function CarShadow({ stateRef }: { stateRef: MutableRefObject<VehicleAnimationState> }) {
  const uniforms = useMemo(() => ({ power: { value: 0 }, level: { value: 0 } }), []);
  useFrame(() => {
    const p = stateRef.current.progress;
    uniforms.power.value = ease(p, 0.674, 0.756);
    uniforms.level.value = 1 - ease(p, 0.206, 0.282) + ease(p, 0.571, 0.654);
  });
  return (
    <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-2}>
      <planeGeometry args={[2.9, 5.8]} />
      <shaderMaterial
        uniforms={uniforms}
        depthWrite={false}
        transparent
        vertexShader={`
        varying vec2 v;
        void main(){
          v=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`}
        fragmentShader={`
        varying vec2 v;
        uniform float power;
        uniform float level;
        void main(){
          vec2 a=abs(v);
          vec2 footprint=max(a-vec2(.29,.77),0.);
          float body = .34*exp(-dot(footprint,footprint)*10.);
          vec2 t=vec2(a.x-.5,abs(v.y+.048)-.716);
          float tires=.58*exp(-dot(t*t,vec2(65.,124.)));
          vec2 glow=vec2(a.x-.31,v.y-1.33);
          float heat=power*.43*exp(-dot(glow*glow,vec2(7.,2.5)));
          heat *= 1.-smoothstep(2.16,2.88,a.y);
          float shade=(body+tires)*(1.-heat);
          gl_FragColor=vec4(mix(vec3(.14,.088,.069),vec3(1.,.57,.147),heat/max(.001,heat+shade)),level*(shade+heat));
        }`}
      />
    </mesh>
  );
}
