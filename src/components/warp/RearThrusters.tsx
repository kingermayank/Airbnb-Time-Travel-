import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { drive, ease } from './journey';
import type { VehicleAnimationState } from './VehicleModel3D';

// The outer box bounds the emitting gas. Intersect the eye ray with this
// volume so the plume foreshortens correctly as we swing in behind it.
const plumeVertex = /* glsl */ `
  varying vec3 localEye;
  varying vec3 surface;
  void main(){
    localEye = (inverse(modelMatrix) * vec4(cameraPosition,1.)).xyz;
    surface = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const plumeFragment = /* glsl */ `
  varying vec3 localEye;
  varying vec3 surface;
  uniform float pressure;
  uniform float time;
  uniform float side;
  void main(){
    if(pressure < .001) discard;
    vec3 ray = normalize(localEye - surface);
    vec3 edges = (sign(ray)*.5 - surface) / (ray + 1.e-6);
    float span = min(min(edges.x,edges.y),edges.z);
    float heat = 0.;
    float halo = 0.;
    for (int i=0; i<18; ++i) {
      vec3 q = surface + ray * span * ((float(i)+.5)/18.);
      float distance = .5-q.z;
      float t = 42.*time + 2.1*side;
      float wave = 22.*distance-t;
      float vortex = sin(wave + 18.*q.y) * sin(33.*q.x - 2.*wave);
      vec2 point = q.xy;
      point.x -= side*distance*.251;
      point.y -= .091*distance;
      point += distance*(.027*vec2(vortex, sin(wave+.7)) + .018*vec2(cos(57.*q.y+t),vortex));
      // Air leaves each slot individually. The jets mix just aft of the
      // housing, then contract and expand into a short chain of hot cells.
      float slots = (.5-.5*cos(54.*point.y))*(.72-.28*cos(32.4*point.x));
      float jet = mix(.15+1.16*slots,1.,smoothstep(.02,.39,distance));
      float r = length(point*vec2(6.1,4.36));
      float cell = .5+.5*cos(31.*distance-1.86+.21*sin(t));
      float width = .74-.467*distance + .15*vortex*distance-.16*cell;
      float rn = r/max(width,.14);
      float plume = exp(-pow(rn,2.71));
      float spine = exp(-rn*rn*5.9);
      float flow = .8 + .15*sin(wave+8.*r) + .13*vortex;
      float fade = 1. - smoothstep(.19,1.,distance);
      heat += jet*fade*(plume*flow+spine*(.35+1.4*cell));
      halo += exp(-r*r*1.72)*fade;
    }
    heat *= pressure * .293 * (span+.37);
    halo *= pressure * .079 * span;
    float intensity = heat + halo*.51;
    vec3 colour = mix(vec3(.98,.21,.022),vec3(1.,.69,.174),smoothstep(.125,.68,intensity));
    colour = mix(colour,vec3(1.,.986,.79),smoothstep(.53,1.43,intensity));
    colour = mix(colour,vec3(1.),smoothstep(1.35,2.73,intensity));
    gl_FragColor = vec4(colour,1.-exp(-2.18*intensity));
  }
`;

function Thruster({
  side,
  stateRef,
}: {
  side: number;
  stateRef: MutableRefObject<VehicleAnimationState>;
}) {
  const lamps = useRef<THREE.MeshBasicMaterial>(null);
  const spill = useRef<THREE.PointLight>(null);
  const exhaust = useRef<THREE.Mesh>(null);
  const housing = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({ pressure: { value: 0 }, time: { value: 0 }, side: { value: side } }),
    [side]
  );
  useFrame(() => {
    const p = stateRef.current.progress;
    if (!housing.current || !lamps.current || !spill.current || !exhaust.current) return;
    // Keep both point lights in the scene from the first frame. Removing
    // a light during flight would recompile every lit material at ignition.
    housing.current.visible = exhaust.current.visible = p >= 0.5 || p === 0;
    const light = ease(p, 0.516 + side * 0.004, 0.62);
    const surge = ease(p, 0.577, 0.658);
    const fire = drive(p).ignition;
    const flicker = 1 + 0.046 * Math.sin(p * 366 + side) + 0.027 * Math.sin(p * 625);
    lamps.current.color.setRGB(1, 0.048 + 0.44 * light, 0.004 + 0.16 * fire);
    lamps.current.opacity = light;
    spill.current.intensity = 0.128 * light * flicker;
    const length = 0.118 + surge * 1.31 + ease(p, 0.691, 0.821) * 2.54;
    exhaust.current.scale.set(0.648, 0.89, length);
    exhaust.current.position.z = -0.104 - length / 2;
    uniforms.pressure.value = fire * flicker;
    uniforms.time.value = p * 3;
  });
  return (
    <group position={[side * 0.268 * 1.122, 0.772, -1.169]}>
      {/* Set behind the cast louvers so the light starts inside each of the eight cells. */}
      <mesh ref={housing} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.25, 0.424]} />
        <meshBasicMaterial ref={lamps} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <pointLight
        ref={spill}
        position={[0, 0, -0.22]}
        color="#ff8b35"
        intensity={0}
        distance={0.79}
      />
      <mesh ref={exhaust} renderOrder={2}>
        <boxGeometry />
        <shaderMaterial
          vertexShader={plumeVertex}
          fragmentShader={plumeFragment}
          side={THREE.BackSide}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export function RearThrusters({ stateRef }: { stateRef: MutableRefObject<VehicleAnimationState> }) {
  return (
    <>
      <Thruster side={-1} stateRef={stateRef} />
      <Thruster side={1} stateRef={stateRef} />
    </>
  );
}
