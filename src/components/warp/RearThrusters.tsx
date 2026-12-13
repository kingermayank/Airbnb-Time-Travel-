import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { ease } from './journey';
import type { VehicleAnimationState } from './VehicleModel3D';

type Props = { stateRef: MutableRefObject<VehicleAnimationState> };

// Follow the paired flux carriers from the roof hoop to the lower clamp.
// Coordinates include the GLB's 1.122 lateral scale and deck lift.
function arcStrip(side: number) {
  const path = new THREE.CatmullRomCurve3(
    [
      [0, 0.932, -0.47],
      [0.33, 0.931, -0.47],
      [0.46, 0.89, -0.48],
      [0.55, 0.746, -0.5],
      [0.613, 0.645, -0.56],
      [0.657, 0.61, -0.71],
      [0.661, 0.57, -0.95],
      [0.649, 0.49, -1.093],
      [0.635, 0.31, -1.116],
      [0.58, 0.192, -1.18],
      [0.45, 0.172, -1.215],
      [0.25, 0.175, -1.225],
    ].map(([x, y, z]) => new THREE.Vector3(x * side, y, z))
  );
  const steps = 96;
  const strip = new THREE.PlaneGeometry(1, 1, steps, 1);
  const tangents = new THREE.BufferAttribute(
    new Float32Array(strip.attributes.position.count * 3),
    3
  );
  for (let i = 0; i <= steps; i++) {
    const point = path.getPointAt(i / steps);
    const tangent = path.getTangentAt(i / steps);
    for (const j of [i, i + steps + 1]) {
      strip.attributes.position.setXYZ(j, point.x, point.y, point.z);
      tangents.setXYZ(j, tangent.x, tangent.y, tangent.z);
    }
  }
  strip.setAttribute('direction', tangents);
  return strip;
}

// The spark is a narrow, depth-tested ribbon. Only its own pixels emit
// cool light. No blue lighting is applied to the steel or the glass.
const arcVertex = /* glsl */ `
  attribute vec3 direction;
  uniform float progress, side;
  varying vec2 v;
  float jitter(float x) {return fract(sin(x*32.321+side)*4571.31)-.5;}
  void main() {
    v = vec2(uv.x,2.*uv.y-1.);
    vec4 pos = modelViewMatrix * vec4(position,1.);
    vec3 tangent = mat3(modelViewMatrix)*direction;
    vec2 normal = normalize(vec2(-tangent.y,tangent.x)+vec2(.00001));
    float seed = floor(uv.x*96.+.5);
    float phase = progress*34.;
    float bend = mix(jitter(seed+floor(phase)),jitter(seed+floor(phase)+1.),fract(phase));
    float edge = sin(uv.x*3.14159);
    pos.xy += normal*(.057*v.y + edge*(.037*bend+.012*sin(seed*.58+phase)));
    gl_Position = projectionMatrix*pos;
  }
`;
const arcFragment = /* glsl */ `
  uniform float progress, side;
  varying vec2 v;
  void main(){
    float head = (progress-.49-side*.009)*4.9;
    float d = v.x-head;
    float pulse = exp(-d*d*22.)+.56*exp(-pow(abs(d+.38),2.)*47.);
    float flash = exp(-pow(abs((progress-.705)*62.),2.));
    float strength = (.89*pulse+.69*flash)*smoothstep(.45,.53,progress)
                   *(1.-smoothstep(.704,.753,progress));
    strength *= smoothstep(0.,.07,v.x)*(1.-smoothstep(.91,1.,v.x));
    float core = 1.-smoothstep(.054,.17,abs(v.y));
    float aura = exp(-v.y*v.y*4.);
    gl_FragColor = vec4(mix(vec3(.39,.785,1.),vec3(.96,1.,1.),core),
                        min(1.,strength*(.42*aura+core)));
  }
`;

const vapourFragment = /* glsl */ `
  varying vec2 v;
  uniform float progress, side;
  void main() {
    float age = (progress-.545-side*.007)/.177;
    vec2 q=v;
    q.x -= .19*side*age;
    q.y -= .49*age;
    float curl = sin(11.*q.y+side*4.+4.*age)*sin(15.*q.x-5.*age);
    float fog = exp(-dot(q*q,vec2(7.,5.)) / (.55+age*age));
    float pulse = smoothstep(0.,.38,age)*(1.-smoothstep(.38,1.,age));
    float edge = 1.-smoothstep(.68,1.,max(abs(v.x),abs(v.y)));
    gl_FragColor = vec4(1.,.986,.952,pulse*fog*edge*(.43+.14*curl));
  }
`;

function Vent({ side, stateRef }: Props & { side: number }) {
  const spill = useRef<THREE.PointLight>(null);
  const strip = useMemo(() => arcStrip(side), [side]);
  const uniforms = useMemo(
    () => ({ progress: { value: 0 }, heat: { value: 0 }, side: { value: side } }),
    [side]
  );
  useFrame(() => {
    const p = stateRef.current.progress;
    uniforms.progress.value = p;
    if (!spill.current) return;
    const light = ease(p, 0.516 + side * 0.004, 0.615) * (1 - 0.85 * ease(p, 0.695, 0.797));
    uniforms.heat.value = light;
    spill.current.intensity = 0.042 * light;
  });
  return (
    <>
      <mesh geometry={strip} renderOrder={4}>
        <shaderMaterial
          vertexShader={arcVertex}
          fragmentShader={arcFragment}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          forceSinglePass
          uniforms={uniforms}
        />
      </mesh>
      <group position={[side * 0.268 * 1.122, 0.772, -1.169]}>
        <mesh rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.25, 0.424]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            uniforms={uniforms}
            vertexShader={`
              varying vec2 v;
              void main(){
                v=uv;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
              }
            `}
            fragmentShader={`
              varying vec2 v;
              uniform float heat;
              void main(){
                // Four recessed rows split by the central web.
                vec2 cell=fract(v*vec2(2.,4.))-.5;
                float core=exp(-dot(cell*cell,vec2(4.,8.)));
                float value=heat*(.43+.57*core)*(1.-.46*abs(2.*v.y-1.));
                vec3 amber=mix(vec3(.95,.235,.046),vec3(1.,.817,.39),value);
                gl_FragColor=vec4(amber,value);
              }
            `}
          />
        </mesh>
        <pointLight
          ref={spill}
          position={[0, 0, -0.19]}
          color="#ff933e"
          intensity={0}
          distance={0.46}
        />
        <mesh renderOrder={2}>
          <planeGeometry args={[0.72, 0.79]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            uniforms={uniforms}
            vertexShader={`
            uniform float progress;
            varying vec2 v;
            void main(){
              v=uv*2.-1.;
              float drift = smoothstep(.54,.73,progress);
              vec4 centre = modelViewMatrix*vec4(0.,.04,-.17-.38*drift,1.);
              centre.xy += position.xy*(.67+.51*drift);
              gl_Position=projectionMatrix*centre;
            }
          `}
            fragmentShader={vapourFragment}
          />
        </mesh>
      </group>
    </>
  );
}

export function RearThrusters({ stateRef }: Props) {
  return (
    <>
      <Vent side={-1} stateRef={stateRef} />
      <Vent side={1} stateRef={stateRef} />
    </>
  );
}
