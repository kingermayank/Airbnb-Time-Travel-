/**
 * Bespoke 3D DeLorean Time Machine warp sequence (React Three Fiber + custom GLSL shaders).
 *
 * Choreography across normalized progress (0 -> 1):
 * - 0.00 -> 0.58: Night highway accelerates 0 -> 88 MPH; flux capacitor pulses intensify;
 *                 twin molten tire trails ignite (~52 MPH); electric arcs crackle around viewport.
 * - 0.58 -> 0.74: 88 MPH BREAKTHROUGH — FOV snaps wide, lightning surges, vertical cyan-white
 *                 temporal fissure rips open at the vanishing point.
 * - 0.74 -> 1.00: Camera punches through the rift; hyper-streaks bloom into the destination era.
 */
import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WarpSceneProps } from './types';

const ROAD_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ROAD_FRAGMENT_SHADER = `
  uniform float uScroll;
  uniform float uSpeed;
  uniform float uCharge;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    // vUv.y = 0 near camera, 1 far horizon
    float x = (vUv.x - 0.5) * 2.0; // -1..1
    float depthFade = pow(1.0 - vUv.y, 1.25);
    float horizonGlow = smoothstep(0.65, 1.0, vUv.y);

    // Subtle dark metallic road surface
    vec3 col = mix(vec3(0.015, 0.025, 0.055), vec3(0.03, 0.08, 0.18), horizonGlow);

    // Perspective grid lines accelerating toward camera
    float gridZ = fract(vUv.y * 28.0 - uScroll);
    float hLine = smoothstep(0.055, 0.0, gridZ) + smoothstep(0.945, 1.0, gridZ);

    float gridX = abs(fract(x * 7.0 + 0.5) - 0.5);
    float vLine = smoothstep(0.035, 0.0, gridX);

    vec3 gridColor = mix(vec3(0.10, 0.45, 0.88), vec3(0.45, 0.90, 1.0), uCharge);
    col += gridColor * (hLine * 0.42 + vLine * 0.25) * depthFade;

    // Highway outer boundaries
    float edgeMask = smoothstep(0.025, 0.0, abs(abs(x) - 0.42));
    col += vec3(0.28, 0.78, 1.0) * edgeMask * (0.55 + uCharge * 0.7) * depthFade;

    // Dashed amber center highway divider
    float centerX = smoothstep(0.014, 0.0, abs(x));
    float dash = step(0.42, fract(vUv.y * 16.0 - uScroll * 1.4));
    col += vec3(1.0, 0.65, 0.18) * centerX * dash * 0.85 * depthFade;

    // Twin flaming tire trails igniting above ~52 MPH (uSpeed > 0.58)
    float flameActivation = smoothstep(0.50, 0.88, uSpeed);
    float trackL = exp(-pow((x + 0.175) * 22.0, 2.0));
    float trackR = exp(-pow((x - 0.175) * 22.0, 2.0));
    float tracks = trackL + trackR;

    float fNoise = noise(vec2(x * 16.0, vUv.y * 26.0 - uScroll * 2.4)) * 0.65
                 + noise(vec2(x * 32.0, vUv.y * 54.0 - uScroll * 4.2)) * 0.35;
    float flameShape = tracks * (0.55 + 0.85 * fNoise) * flameActivation;
    // Flames stretch further down road as speed climbs
    float flameReach = smoothstep(0.98, 0.15, vUv.y - (1.0 - flameActivation) * 0.5);
    flameShape *= flameReach;

    vec3 fireCol = mix(vec3(1.0, 0.25, 0.02), vec3(1.0, 0.72, 0.12), clamp(flameShape * 1.1, 0.0, 1.0));
    fireCol = mix(fireCol, vec3(1.0, 0.96, 0.82), smoothstep(0.7, 1.15, flameShape));
    col += fireCol * flameShape * 2.1;

    // Horizon rift bloom reflected on road
    float centerGlow = exp(-pow(x * 2.6, 2.0)) * horizonGlow;
    col += mix(vec3(0.2, 0.75, 1.0), vec3(0.92, 0.98, 1.0), uCharge) * centerGlow * (0.65 + uCharge * 1.6);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const RIFT_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIFT_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uOpen;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Jagged electric energy corona
    float n = noise(vec2(angle * 4.0 + uTime * 2.5, r * 6.0 - uTime * 4.5));
    float tearX = abs(p.x) / max(0.06, uOpen * 1.35);
    float tearY = abs(p.y) / max(0.28, 0.55 + uOpen * 0.9);
    float tearDist = length(vec2(tearX, tearY)) - n * 0.28;

    float core = smoothstep(0.65, 0.02, tearDist);
    float rim = smoothstep(0.95, 0.42, tearDist) - core * 0.5;

    vec3 col = vec3(0.0);
    col += vec3(0.18, 0.72, 1.0) * rim * 1.8;
    col += vec3(1.0, 0.62, 0.16) * rim * n * 0.9;
    col += vec3(0.95, 0.99, 1.0) * core * 2.4;

    float alpha = clamp((core + rim) * smoothstep(0.0, 0.12, uOpen), 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

function HighwayPlane({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const scrollRef = useRef(0);

  const uniforms = useMemo(
    () => ({
      uScroll: { value: 0 },
      uSpeed: { value: 0 },
      uCharge: { value: 0 },
    }),
    [],
  );

  useFrame((_, delta) => {
    const p = progressRef.current;
    // Speed curve: ramps smoothly 0 -> 1 by p = 0.62 (88 MPH), then surges into hyperspace
    const speedNorm = Math.min(1, Math.pow(p / 0.62, 1.35));
    const hyperBoost = p > 0.62 ? 1 + (p - 0.62) * 5.0 : 1;
    scrollRef.current += delta * (1.2 + speedNorm * 8.5 * hyperBoost);

    if (matRef.current) {
      matRef.current.uniforms.uScroll.value = scrollRef.current;
      matRef.current.uniforms.uSpeed.value = speedNorm;
      matRef.current.uniforms.uCharge.value = THREE.MathUtils.smoothstep(p, 0.35, 0.72);
    }
  });

  return (
    <mesh position={[0, -2.2, -28]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[28, 72, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={ROAD_VERTEX_SHADER}
        fragmentShader={ROAD_FRAGMENT_SHADER}
      />
    </mesh>
  );
}

/** Iconic Y-shaped Flux Capacitor glowing in the distance ahead of the car */
function FluxCapacitorBeacon({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const coreRef = useRef<THREE.Mesh>(null);

  // Three arms of the Y: upper-left, upper-right, straight down
  const arms = useMemo(
    () => [
      { angle: Math.PI / 4 + Math.PI / 2, dir: new THREE.Vector3(-0.707, 0.707, 0) },
      { angle: -Math.PI / 4 + Math.PI / 2, dir: new THREE.Vector3(0.707, 0.707, 0) },
      { angle: -Math.PI / 2, dir: new THREE.Vector3(0, -1, 0) },
    ],
    [],
  );

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const charge = THREE.MathUtils.smoothstep(p, 0.08, 0.68);

    if (groupRef.current) {
      // Rush forward toward camera when breaking through 88 MPH
      const z = p < 0.62 ? -24 + charge * 4 : -20 + ((p - 0.62) / 0.38) * 24;
      groupRef.current.position.set(0, 0.7, z);
      const scale = 0.85 + charge * 0.55;
      groupRef.current.scale.setScalar(scale);
    }

    // Pulse beads travel inward along each arm toward the center node
    pulseRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const armIdx = Math.floor(idx / 3);
      const beadIdx = idx % 3;
      const arm = arms[armIdx];
      const speed = 1.6 + charge * 5.2;
      const frac = 1.0 - ((t * speed + beadIdx / 3) % 1);
      const dist = 0.25 + frac * 1.95;
      mesh.position.copy(arm.dir).multiplyScalar(dist);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.35 + charge * 0.65;
    });

    if (coreRef.current) {
      const s = 0.22 + Math.sin(t * (8 + charge * 18)) * 0.06 + charge * 0.25;
      coreRef.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.7, -24]}>
      {arms.map((arm, armIdx) => (
        <group key={armIdx}>
          {/* Conduit rail */}
          <mesh
            position={[arm.dir.x * 1.15, arm.dir.y * 1.15, 0]}
            rotation={[0, 0, arm.angle - Math.PI / 2]}
          >
            <cylinderGeometry args={[0.045, 0.045, 2.2, 8]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.45} blending={THREE.AdditiveBlending} />
          </mesh>
          {/* Traveling plasma pulses */}
          {[0, 1, 2].map((bead) => (
            <mesh
              key={bead}
              ref={(el) => {
                pulseRefs.current[armIdx * 3 + bead] = el;
              }}
            >
              <sphereGeometry args={[0.12, 10, 10]} />
              <meshBasicMaterial
                color={bead === 0 ? '#FFFFFF' : '#7DD3FC'}
                transparent
                opacity={0.85}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Central Flux Core */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial color="#E0F7FF" transparent opacity={0.95} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

/** Procedural 3D lightning arcs crackling around the car as it approaches 1.21 GW */
function ElectricArcs({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const ARC_COUNT = 6;
  const SEGMENTS = 14;

  const lines = useMemo(() => {
    return Array.from({ length: ARC_COUNT }, (_, i) => {
      const positions = new Float32Array((SEGMENTS + 1) * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? '#7DD3FC' : '#FDE68A',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });
      return new THREE.Line(geo, mat);
    });
  }, []);

  const tickRef = useRef(0);

  useFrame((_, delta) => {
    const p = progressRef.current;
    const intensity = THREE.MathUtils.smoothstep(p, 0.24, 0.66) * (1 - THREE.MathUtils.smoothstep(p, 0.86, 0.98));
    tickRef.current += delta;

    // Refresh jagged geometry at ~24fps for crisp electric snap
    const shouldRebuild = tickRef.current > 0.04;
    if (shouldRebuild) tickRef.current = 0;

    lines.forEach((line, idx) => {
      const mat = line.material as THREE.LineBasicMaterial;
      const flicker = Math.sin(performance.now() * 0.03 + idx * 1.9) > -0.25 ? 1 : 0.15;
      mat.opacity = intensity * flicker * 0.92;

      if (!shouldRebuild || intensity <= 0.01) return;

      const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      const angle = (idx / ARC_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const radiusEnd = 3.8 + Math.random() * 2.8;
      const startX = (Math.random() - 0.5) * 0.8;
      const startY = 0.6 + (Math.random() - 0.5) * 0.6;
      const startZ = -22;
      const endX = Math.cos(angle) * radiusEnd;
      const endY = Math.sin(angle) * radiusEnd * 0.65 + 0.2;
      const endZ = -2.5;

      for (let s = 0; s <= SEGMENTS; s++) {
        const f = s / SEGMENTS;
        const jitter = Math.sin(f * Math.PI) * (0.45 + intensity * 0.65);
        const x = THREE.MathUtils.lerp(startX, endX, f) + (Math.random() - 0.5) * jitter;
        const y = THREE.MathUtils.lerp(startY, endY, f) + (Math.random() - 0.5) * jitter;
        const z = THREE.MathUtils.lerp(startZ, endZ, f);
        attr.setXYZ(s, x, y, z);
      }
      attr.needsUpdate = true;
    });
  });

  return (
    <group>
      {lines.map((line, idx) => (
        <primitive key={idx} object={line} />
      ))}
    </group>
  );
}

/** Elongated velocity-stretched light streaks rushing past the DeLorean */
function SpeedStreaks({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const COUNT = 480;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const palette = ['#38BDF8', '#E0F2FE', '#FB923C', '#FDE68A', '#93C5FD'];
    return Array.from({ length: COUNT }, () => {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.6 + Math.random() * 11;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.65 + 1.2,
        z: -Math.random() * 75,
        speed: 0.7 + Math.random() * 1.1,
        color: new THREE.Color(palette[Math.floor(Math.random() * palette.length)]),
      };
    });
  }, []);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const p = progressRef.current;
    const speedNorm = Math.min(1, Math.pow(p / 0.62, 1.3));
    const hyper = p > 0.62 ? 1 + (p - 0.62) * 3.8 : 1;
    const zVel = (14 + speedNorm * 65) * hyper;
    const stretch = 0.6 + speedNorm * 5.2 * hyper;

    for (let i = 0; i < COUNT; i++) {
      const item = particles[i];
      item.z += delta * zVel * item.speed;
      if (item.z > 6) {
        item.z = -72 - Math.random() * 10;
      }
      dummy.position.set(item.x, item.y, item.z);
      dummy.scale.set(0.025, 0.025, stretch);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, item.color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  );
}

/** 88 MPH Vertical Temporal Rift expanding at the vanishing point */
function TemporalRiftPortal({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpen: { value: 0 },
    }),
    [],
  );

  useFrame((state) => {
    const p = progressRef.current;
    const open = THREE.MathUtils.smoothstep(p, 0.56, 0.86);
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      matRef.current.uniforms.uOpen.value = open;
    }
    if (meshRef.current) {
      const scale = 3.5 + open * 18;
      meshRef.current.scale.set(scale, scale * 0.9, 1);
      meshRef.current.position.z = THREE.MathUtils.lerp(-22, -4, open);
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0.6, -22]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={RIFT_VERTEX_SHADER}
        fragmentShader={RIFT_FRAGMENT_SHADER}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

function DeloreanCameraRig({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const { camera } = useThree();

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const persp = camera as THREE.PerspectiveCamera;

    // Dynamic FOV widening as you approach and smash 88 MPH
    const targetFov = p < 0.62
      ? THREE.MathUtils.lerp(54, 84, Math.pow(p / 0.62, 1.5))
      : THREE.MathUtils.lerp(84, 108, (p - 0.62) / 0.38);
    persp.fov = THREE.MathUtils.lerp(persp.fov, targetFov, 0.14);
    persp.updateProjectionMatrix();

    // High-speed cockpit vibration peaking right at 88 MPH
    const shakeAmp = THREE.MathUtils.smoothstep(p, 0.42, 0.66) * (1 - THREE.MathUtils.smoothstep(p, 0.78, 0.94)) * 0.12;
    persp.position.x = Math.sin(t * 48) * shakeAmp;
    persp.position.y = 0.25 + Math.cos(t * 62) * shakeAmp * 0.7;
    persp.rotation.z = Math.sin(t * 12) * shakeAmp * 0.35;
  });

  return null;
}

export function DeloreanWarpScene({ progressRef }: WarpSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.25, 3.2], fov: 54, near: 0.1, far: 140 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#030612']} />
      <fog attach="fog" args={['#030612', 18, 66]} />
      <DeloreanCameraRig progressRef={progressRef} />
      <HighwayPlane progressRef={progressRef} />
      <FluxCapacitorBeacon progressRef={progressRef} />
      <SpeedStreaks progressRef={progressRef} />
      <ElectricArcs progressRef={progressRef} />
      <TemporalRiftPortal progressRef={progressRef} />
    </Canvas>
  );
}
