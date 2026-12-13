import { useMemo, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { drive, ease } from './journey';
import type { VehicleAnimationState } from './VehicleModel3D';

// The camera moves away while the model stays at the origin. Extend the
// two burning tyre marks by the distance rolled, in the same ground plane.
export function CarShadow({ stateRef }: { stateRef: MutableRefObject<VehicleAnimationState> }) {
  const uniforms = useMemo(
    () => ({ travel: { value: 0 }, time: { value: 0 }, power: { value: 0 } }),
    []
  );
  useFrame(() => {
    const p = stateRef.current.progress;
    uniforms.travel.value = drive(p).distance;
    uniforms.time.value = p * 3;
    uniforms.power.value = ease(p, 0.698, 0.745) * (1 - ease(p, 0.795, 0.875));
  });
  return (
    <mesh
      position={[0, -0.04, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={-2}
      frustumCulled={false}
    >
      <planeGeometry args={[2.9, 5.8]} />
      <shaderMaterial
        uniforms={uniforms}
        depthWrite={false}
        transparent
        vertexShader={`
        varying vec2 v;
        uniform float travel;
        void main(){
          v=position.xy;
          v.y += uv.y*max(0.,travel*.84-1.64);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(v,0.,1.);
        }`}
        fragmentShader={`
        varying vec2 v;
        uniform float travel, time, power;
        float hash(vec2 p) {
          return fract(sin(dot(p,vec2(31.72,56.49)))*4702.31);
        }
        float noiseAt(vec2 p) {
          vec2 i=floor(p), f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                     mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
        }
        void main(){
          vec2 a=abs(v);
          vec2 footprint=max(a-vec2(.29,.77),0.);
          float body = .34*exp(-dot(footprint,footprint)*10.);
          vec2 t=vec2(a.x-.5,abs(v.y+.048)-.716);
          float shade=body+.58*exp(-dot(t*t,vec2(65.,124.)));
          vec3 shadow=vec3(.14,.088,.069);
          float x=a.x-.505;
          float z=v.y-.666;
          if(power<=0. || abs(x)>.41 || z<0.) {
            gl_FragColor=vec4(shadow,shade);
            return;
          }
          float reach=max(.001,travel*.84);
          float mask=power*smoothstep(0.,.134,z)*(1.-smoothstep(.58*reach,reach,z));
          // Noise sticks to the track as the tyres accelerate over it.
          vec2 u=vec2(v.x*26.+time*5.,(z-travel)*6.);
          float n=noiseAt(u)+.52*noiseAt(u*2.43-time*9.);
          float edge=abs(x+.022*(n-.76));
          float burn=1.-smoothstep(.02,.074+n*.035,edge);
          float heat=mask*(burn*(.42+.62*n)+.32*exp(-x*x*39.));
          vec3 flame=mix(vec3(1.,.34,.036),vec3(1.,.709,.1),smoothstep(.28,.94,heat));
          flame=mix(flame,vec3(1.,.974,.78),smoothstep(.85,1.33,heat));
          float alpha=min(heat,1.);
          float total=alpha+shade*(1.-alpha);
          gl_FragColor=vec4(mix(shadow,flame,alpha/max(total,.001)),total);
        }`}
      />
    </mesh>
  );
}
