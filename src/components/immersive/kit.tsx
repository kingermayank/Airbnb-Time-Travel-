import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { bumpNoise, terrainNoise } from './textures';
import type { Vec3 } from './types';

/** Small seeded random generator so scattered props land in the same place every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Sky ----------

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w;
  }
`;

const skyFragment = /* glsl */ `
  uniform vec3 top;
  uniform vec3 horizon;
  uniform vec3 bottom;
  uniform vec3 sunDir;
  uniform vec3 sunColor;
  uniform float sunSize;
  uniform float glow;
  uniform float stars;
  varying vec3 vDir;
  float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    vec3 d = normalize(vDir);
    float y = d.y;
    vec3 col = y > 0.0 ? mix(horizon, top, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(horizon, bottom, pow(clamp(-y, 0.0, 1.0), 0.4));
    float s = max(dot(d, normalize(sunDir)), 0.0);
    col += sunColor * (pow(s, 1.0 / max(sunSize, 0.0001) * 900.0) * 6.0 + pow(s, 12.0) * glow * 0.5 + pow(s, 3.0) * glow * 0.12);
    if (stars > 0.0 && y > 0.0) {
      vec2 g = floor(vec2(atan(d.z, d.x) * 380.0, asin(y) * 380.0));
      float r = h21(g);
      col += vec3(step(0.9975, r) * stars * (0.4 + 0.6 * h21(g + 7.0))) * smoothstep(0.0, 0.25, y);
    }
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function SkyDome({
  top,
  horizon,
  bottom = horizon,
  sunDir = [0.5, 0.4, -0.6],
  sunColor = '#fff3d6',
  sunSize = 1,
  glow = 1,
  stars = 0,
}: {
  top: string;
  horizon: string;
  bottom?: string;
  sunDir?: Vec3;
  sunColor?: string;
  sunSize?: number;
  glow?: number;
  stars?: number;
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color(top) },
          horizon: { value: new THREE.Color(horizon) },
          bottom: { value: new THREE.Color(bottom) },
          sunDir: { value: new THREE.Vector3(...sunDir) },
          sunColor: { value: new THREE.Color(sunColor) },
          sunSize: { value: sunSize },
          glow: { value: glow },
          stars: { value: stars },
        },
      }),
    [top, horizon, bottom, sunDir[0], sunDir[1], sunDir[2], sunColor, sunSize, glow, stars],
  );
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  );
}

// ---------- Ground ----------

export function Terrain({
  size = 600,
  segments = 160,
  height,
  map,
  color = '#ffffff',
  repeat = 60,
  roughness = 1,
  position = [0, 0, 0],
}: {
  size?: number;
  segments?: number;
  height: (x: number, z: number) => number;
  map?: THREE.Texture;
  color?: string;
  repeat?: number;
  roughness?: number;
  position?: Vec3;
}) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, segments, segments);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      p.setY(i, height(p.getX(i) + position[0], p.getZ(i) + position[2]));
    }
    g.computeVertexNormals();
    return g;
    // height is a stable module-level function in each scene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, segments]);
  const tex = useMemo(() => {
    if (!map) return undefined;
    const t = map.clone();
    t.repeat.set(repeat, repeat);
    t.needsUpdate = true;
    return t;
  }, [map, repeat]);
  return (
    <mesh geometry={geometry} position={position} receiveShadow>
      <meshStandardMaterial map={tex} color={color} roughness={roughness} />
    </mesh>
  );
}

/** Rolling hills/mountains helper built from layered noise. */
export function hills(amplitude: number, frequency: number, seed = 3) {
  return (x: number, z: number) => terrainNoise(x * frequency, z * frequency, seed) * amplitude;
}

/** Scattered rocks or boulders on a height field. */
export function Rocks({
  count = 60,
  radius = 40,
  minRadius = 4,
  size = [0.2, 1],
  color = '#7a6a5a',
  seed = 5,
  ground = () => 0,
  center = [0, 0, 0],
  avoid,
}: {
  count?: number;
  radius?: number;
  minRadius?: number;
  size?: [number, number];
  color?: string;
  seed?: number;
  ground?: (x: number, z: number) => number;
  center?: Vec3;
  /** Return true where no rock should land (e.g. under a building). */
  avoid?: (x: number, z: number) => boolean;
}) {
  const items = useMemo(() => {
    const r = rng(seed);
    const out: { p: Vec3; s: Vec3; rot: Vec3 }[] = [];
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const d = minRadius + Math.sqrt(r()) * (radius - minRadius);
      const x = center[0] + Math.cos(a) * d;
      const z = center[2] + Math.sin(a) * d;
      const s = size[0] + Math.pow(r(), 2.5) * (size[1] - size[0]);
      const rx = r();
      const ry = r();
      const rz = r();
      if (avoid?.(x, z)) continue;
      out.push({
        p: [x, ground(x, z) + s * 0.25, z],
        s: [s * (0.8 + r() * 0.6), s * (0.5 + r() * 0.4), s * (0.8 + r() * 0.6)],
        rot: [rx * 3, ry * 3, rz * 3],
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, radius, seed]);
  return (
    <instancedMesh
      ref={(mesh) => {
        if (!mesh) return;
        const m = new THREE.Object3D();
        items.forEach((it, i) => {
          m.position.set(...it.p);
          m.scale.set(...it.s);
          m.rotation.set(...it.rot);
          m.updateMatrix();
          mesh.setMatrixAt(i, m.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }}
      args={[undefined, undefined, items.length]}
      castShadow
      receiveShadow
    >
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={color} roughness={0.95} flatShading />
    </instancedMesh>
  );
}

// ---------- Lights and reflections ----------

/** Soft studio-style reflections built locally (no HDR download). */
export function Reflections({ color = '#ffffff', intensity = 1 }: { color?: string; intensity?: number }) {
  return (
    <Environment resolution={64} frames={1}>
      <Lightformer form="rect" intensity={2 * intensity} color={color} position={[0, 5, -6]} scale={[10, 3, 1]} />
      <Lightformer form="rect" intensity={1 * intensity} color={color} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} />
      <Lightformer form="rect" intensity={1 * intensity} color={color} position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
      <Lightformer form="ring" intensity={1.5 * intensity} color={color} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={4} />
    </Environment>
  );
}

/** A warm practical light: a glowing bulb plus a point light. */
export function Lamp({
  position,
  color = '#ffcf8a',
  intensity = 6,
  distance = 7,
  bulb = 0.06,
  castShadow = false,
}: {
  position: Vec3;
  color?: string;
  intensity?: number;
  distance?: number;
  bulb?: number;
  castShadow?: boolean;
}) {
  return (
    <group position={position}>
      {bulb > 0 && (
        <mesh>
          <sphereGeometry args={[bulb, 12, 8]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      )}
      <pointLight color={color} intensity={intensity} distance={distance} decay={2} castShadow={castShadow} shadow-bias={-0.002} />
    </group>
  );
}

/** Sun with a shadow box sized for a room-scale scene. */
export function Sun({
  position,
  color = '#fff2dc',
  intensity = 3,
  shadows = true,
  extent = 14,
  target = [0, 0, 0],
}: {
  position: Vec3;
  color?: string;
  intensity?: number;
  shadows?: boolean;
  extent?: number;
  target?: Vec3;
}) {
  const light = useRef<THREE.DirectionalLight>(null);
  const tgt = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...target);
    return o;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <primitive object={tgt} />
      <directionalLight
        ref={light}
        position={position}
        color={color}
        intensity={intensity}
        target={tgt}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent}
        shadow-camera-bottom={-extent}
        shadow-camera-near={0.5}
        shadow-camera-far={120}
      />
    </>
  );
}

// ---------- Materials ----------

export function glassMaterial(tint = '#cfe3ec', opacity = 0.16) {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    transparent: true,
    opacity,
    roughness: 0.04,
    metalness: 0,
    reflectivity: 0.6,
    clearcoat: 1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/** A gently moving water surface. */
export function Water({
  size = [400, 400],
  position = [0, 0, 0],
  color = '#2f6f84',
  roughness = 0.12,
  speed = 0.02,
  bump = 0.06,
  opacity = 1,
  repeat = 30,
  round = false,
}: {
  size?: [number, number];
  /** Draws a disc of diameter size[0] instead of a rectangle, for round pools. */
  round?: boolean;
  position?: Vec3;
  color?: string;
  roughness?: number;
  speed?: number;
  bump?: number;
  opacity?: number;
  repeat?: number;
}) {
  const tex = useMemo(() => {
    const t = bumpNoise(10, 77, 256).clone();
    t.repeat.set(repeat, repeat);
    t.needsUpdate = true;
    return t;
  }, [repeat]);
  useFrame((_, dt) => {
    tex.offset.x += dt * speed;
    tex.offset.y += dt * speed * 0.6;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={position} receiveShadow>
      {round ? <circleGeometry args={[size[0] / 2, 48]} /> : <planeGeometry args={size} />}
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={0.1}
        bumpMap={tex}
        bumpScale={bump}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
}

/** Slow drifting motion for hanging or floating things. */
export function Drift({ children, amount = 0.05, speed = 0.6, phase = 0 }: { children: ReactNode; amount?: number; speed?: number; phase?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = Math.sin(clock.elapsedTime * speed + phase) * amount;
      ref.current.rotation.z = Math.sin(clock.elapsedTime * speed * 0.7 + phase) * amount * 0.3;
    }
  });
  return <group ref={ref}>{children}</group>;
}

/** Flickering firelight for hearths, torches and candles. */
export function Fire({ position, scale = 1, light = 8 }: { position: Vec3; scale?: number; light?: number }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const flames = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const f = 0.85 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 23.1) * 0.04;
    if (lightRef.current) lightRef.current.intensity = light * f;
    if (flames.current) {
      flames.current.children.forEach((c, i) => {
        c.scale.y = 1 + Math.sin(t * (9 + i * 2) + i) * 0.18;
        c.rotation.y = t * (0.5 + i * 0.2);
      });
    }
  });
  return (
    <group position={position} scale={scale}>
      <group ref={flames}>
        <mesh position={[0, 0.22, 0]}>
          <coneGeometry args={[0.16, 0.55, 8]} />
          <meshBasicMaterial color="#ffb347" transparent opacity={0.85} toneMapped={false} />
        </mesh>
        <mesh position={[0.05, 0.15, 0.03]}>
          <coneGeometry args={[0.1, 0.36, 8]} />
          <meshBasicMaterial color="#fff1a8" transparent opacity={0.9} toneMapped={false} />
        </mesh>
        <mesh position={[-0.06, 0.17, -0.02]}>
          <coneGeometry args={[0.09, 0.4, 8]} />
          <meshBasicMaterial color="#ff7a2a" transparent opacity={0.8} toneMapped={false} />
        </mesh>
      </group>
      <pointLight ref={lightRef} position={[0, 0.5, 0]} color="#ff9a45" intensity={light} distance={10 * scale} decay={2} />
    </group>
  );
}
