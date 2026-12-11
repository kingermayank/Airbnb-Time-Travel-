/**
 * Bespoke 3D TARDIS Time Vortex & Phase Materialization sequence (React Three Fiber + GLSL).
 *
 * Choreography across normalized progress (0 -> 1):
 * - 0.00 -> 0.68: Camera plunges down a sinuous volumetric blue-and-gold Time Vortex tunnel
 *                 while a 3D Police Box tumbles gracefully ahead, bathed in swirling plasma.
 * - 0.68 -> 0.90: Vortex parts; the TARDIS stabilizes upright and executes a 3-pulse
 *                 phase-materialization cycle with expanding cerulean temporal rings.
 * - 0.90 -> 1.00: Roof beacon flares into a crisp blue-white arrival bloom.
 */
import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WarpSceneProps } from './types';

const VORTEX_VERTEX_SHADER = `
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const VORTEX_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uEnergy;
  varying vec2 vUv;
  varying float vDepth;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    // Seamless wrap around tube circumference (vUv.y) while scrolling along length (vUv.x)
    float angle = vUv.y * 6.2831853;
    float twist = angle + vUv.x * 11.0 - uTime * 2.1;
    vec2 flowUv = vec2(vUv.x * 7.5 - uTime * 2.35, sin(twist) * 1.45 + cos(twist) * 1.45);

    float cloudA = fbm(flowUv);
    float cloudB = fbm(flowUv * 1.85 + vec2(-uTime * 1.2, cloudA * 1.9));
    float plasma = pow(clamp(cloudA * 0.55 + cloudB * 0.65, 0.0, 1.0), 1.45);

    // Temporal ribbon streaks
    float streak = smoothstep(0.66, 0.92, sin(twist * 3.0 + cloudA * 5.0) * 0.5 + 0.5);

    // Classic cobalt-blue + solar-amber Time Vortex palette
    vec3 deepNavy = vec3(0.015, 0.055, 0.16);
    vec3 tardisBlue = vec3(0.05, 0.28, 0.68);
    vec3 electricCyan = vec3(0.32, 0.68, 1.0);
    vec3 vortexGold = vec3(0.98, 0.65, 0.16);

    vec3 col = mix(deepNavy, tardisBlue, smoothstep(0.18, 0.65, plasma));
    col = mix(col, electricCyan, smoothstep(0.55, 0.92, plasma) * 0.85);
    col += vortexGold * streak * smoothstep(0.38, 0.82, cloudB) * (0.75 + uEnergy * 0.65);

    // Bright focal glow at the far end of the tunnel
    float farGlow = smoothstep(0.58, 1.0, vUv.x);
    col += mix(electricCyan, vec3(1.0, 0.96, 0.88), farGlow) * farGlow * (0.65 + uEnergy * 0.9);

    // Soft fade near camera mouth so geometry edge never pops
    float nearFade = smoothstep(0.0, 0.08, vUv.x);
    gl_FragColor = vec4(col, uOpacity * nearFade);
  }
`;

function VolumetricVortex({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const points = [
      new THREE.Vector3(0, 0, 5),
      new THREE.Vector3(0.65, -0.35, -8),
      new THREE.Vector3(-0.9, 0.5, -22),
      new THREE.Vector3(0.55, 0.2, -38),
      new THREE.Vector3(0, 0, -56),
    ];
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 96, 5.4, 32, false);
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uEnergy: { value: 0 },
    }),
    [],
  );

  useFrame((_, delta) => {
    const p = progressRef.current;
    if (!matRef.current) return;
    const speed = p < 0.7 ? 1.1 + p * 1.4 : THREE.MathUtils.lerp(2.0, 0.35, (p - 0.7) / 0.3);
    matRef.current.uniforms.uTime.value += delta * speed;
    matRef.current.uniforms.uEnergy.value = Math.sin(Math.min(1, p / 0.8) * Math.PI);
    matRef.current.uniforms.uOpacity.value = 1 - THREE.MathUtils.smoothstep(p, 0.66, 0.90);
  });

  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={VORTEX_VERTEX_SHADER}
        fragmentShader={VORTEX_FRAGMENT_SHADER}
        side={THREE.BackSide}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

/** Procedural 3D TARDIS Police Box tumbling through the vortex, then phase-materializing */
function ProceduralTardis({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null);
  const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const windowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const bodyMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const trimMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const signMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const group = groupRef.current;
    if (!group) return;

    // 4-pulse rhythmic breathing opacity during materialization (0.66 -> 0.92)
    let phaseOpacity = 1;
    if (p > 0.64 && p < 0.93) {
      const m = (p - 0.64) / 0.29;
      // 3 distinct fade-out/fade-in pulses settling to solid 1.0
      const pulse = Math.sin(m * Math.PI * 5.0) * 0.5 + 0.5;
      phaseOpacity = THREE.MathUtils.lerp(0.18 + pulse * 0.78, 1.0, Math.pow(m, 1.6));
    }

    // Flight position & tumbling choreography
    if (p < 0.64) {
      const flight = p / 0.64;
      const swayX = Math.sin(t * 2.1) * (1.2 - flight * 0.65);
      const swayY = Math.cos(t * 1.7) * (0.65 - flight * 0.35);
      const z = THREE.MathUtils.lerp(-18, -5.2, THREE.MathUtils.smoothstep(flight, 0, 1));
      group.position.set(swayX, swayY, z);

      // Iconic graceful tumble slowing down as we approach landing
      const tumbleDecay = 1 - THREE.MathUtils.smoothstep(flight, 0.55, 1.0);
      group.rotation.x = Math.sin(t * 1.6) * 0.55 * tumbleDecay;
      group.rotation.y = t * 1.55 * tumbleDecay + 0.38 * (1 - tumbleDecay);
      group.rotation.z = Math.cos(t * 1.35) * 0.48 * tumbleDecay;
    } else {
      // Smoothly hover upright in center for phase materialization
      const settle = THREE.MathUtils.smoothstep(p, 0.64, 0.82);
      group.position.x = THREE.MathUtils.lerp(group.position.x, 0, 0.12);
      group.position.y = THREE.MathUtils.lerp(group.position.y, -0.25 + Math.sin(t * 3.0) * 0.08, 0.12);
      group.position.z = THREE.MathUtils.lerp(group.position.z, -4.6, 0.12);

      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, 0.06, 0.12);
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, 0.42 + settle * 0.25, 0.08);
      group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, 0, 0.12);
    }

    // Apply phase opacity to all TARDIS materials
    if (bodyMatRef.current) bodyMatRef.current.opacity = phaseOpacity;
    if (trimMatRef.current) trimMatRef.current.opacity = phaseOpacity;
    if (signMatRef.current) signMatRef.current.opacity = phaseOpacity * 0.92;
    if (windowMatRef.current) {
      windowMatRef.current.opacity = phaseOpacity * (0.85 + Math.sin(t * 6) * 0.15);
    }
    if (beaconMatRef.current) {
      // Top lamp pulses strongly with the vworp rhythm and flares at arrival
      const lampPulse = 0.5 + 0.5 * Math.sin(t * 5.2);
      const arrivalFlare = THREE.MathUtils.smoothstep(p, 0.84, 0.98);
      beaconMatRef.current.opacity = Math.min(1, 0.45 + lampPulse * 0.55 + arrivalFlare);
    }

    // Expanding materialization energy rings
    ringRefs.current.forEach((ring, idx) => {
      if (!ring) return;
      const mat = ring.material as THREE.MeshBasicMaterial;
      if (p < 0.62) {
        mat.opacity = 0;
        return;
      }
      const cycle = ((t * 1.45 + idx * 0.33) % 1);
      const scale = 0.8 + cycle * 2.8;
      ring.scale.set(scale, scale, 1);
      ring.position.y = -1.25 + cycle * 2.6;
      const envelope = THREE.MathUtils.smoothstep(p, 0.62, 0.72) * (1 - THREE.MathUtils.smoothstep(p, 0.92, 1.0));
      mat.opacity = (1 - cycle) * 0.75 * envelope;
    });
  });

  const corners: Array<[number, number]> = [
    [-0.56, -0.56],
    [0.56, -0.56],
    [-0.56, 0.56],
    [0.56, 0.56],
  ];

  const windowFaces: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [
    { pos: [0, 0.34, 0.575], rot: [0, 0, 0] },
    { pos: [0, 0.34, -0.575], rot: [0, Math.PI, 0] },
    { pos: [0.575, 0.34, 0], rot: [0, Math.PI / 2, 0] },
    { pos: [-0.575, 0.34, 0], rot: [0, -Math.PI / 2, 0] },
  ];

  return (
    <group ref={groupRef} position={[0, 0, -18]}>
      {/* Base plinth */}
      <mesh position={[0, -1.16, 0]}>
        <boxGeometry args={[1.32, 0.14, 1.32]} />
        <meshStandardMaterial
          ref={trimMatRef}
          color="#09366E"
          roughness={0.45}
          metalness={0.25}
          transparent
        />
      </mesh>

      {/* Main Police Box body */}
      <mesh position={[0, -0.04, 0]}>
        <boxGeometry args={[1.12, 2.1, 1.12]} />
        <meshStandardMaterial
          ref={bodyMatRef}
          color="#0C458F"
          roughness={0.38}
          metalness={0.28}
          emissive="#072859"
          emissiveIntensity={0.45}
          transparent
        />
      </mesh>

      {/* 4 Corner pillars */}
      {corners.map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, -0.02, cz]}>
          <boxGeometry args={[0.14, 2.16, 0.14]} />
          <meshStandardMaterial color="#0A3A78" roughness={0.4} metalness={0.25} transparent />
        </mesh>
      ))}

      {/* Signboard header frieze ("POLICE PUBLIC CALL BOX" luminous strip) */}
      <mesh position={[0, 0.94, 0]}>
        <boxGeometry args={[1.28, 0.18, 1.28]} />
        <meshStandardMaterial color="#072C5C" roughness={0.3} metalness={0.35} transparent />
      </mesh>
      <mesh position={[0, 0.94, 0.645]}>
        <planeGeometry args={[1.08, 0.08]} />
        <meshBasicMaterial ref={signMatRef} color="#E2EEFF" transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0.94, -0.645]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.08, 0.08]} />
        <meshBasicMaterial color="#E2EEFF" transparent opacity={0.85} />
      </mesh>

      {/* Stepped roof */}
      <mesh position={[0, 1.11, 0]}>
        <boxGeometry args={[1.1, 0.14, 1.1]} />
        <meshStandardMaterial color="#0B3F82" roughness={0.4} metalness={0.25} transparent />
      </mesh>
      <mesh position={[0, 1.22, 0]}>
        <boxGeometry args={[0.76, 0.1, 0.76]} />
        <meshStandardMaterial color="#0D4B9B" roughness={0.35} metalness={0.3} transparent />
      </mesh>

      {/* Glowing top beacon lantern */}
      <mesh position={[0, 1.38, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.22, 12]} />
        <meshBasicMaterial
          ref={beaconMatRef}
          color="#DFF2FF"
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={[0, 1.51, 0]}>
        <coneGeometry args={[0.14, 0.08, 12]} />
        <meshStandardMaterial color="#0A3A78" roughness={0.4} />
      </mesh>

      {/* Glowing warm-white upper windows on all 4 sides */}
      {windowFaces.map((face, idx) => (
        <group key={idx} position={face.pos} rotation={face.rot}>
          <mesh position={[-0.24, 0, 0]}>
            <planeGeometry args={[0.36, 0.44]} />
            <meshBasicMaterial
              ref={idx === 0 ? windowMatRef : undefined}
              color="#FFF6D6"
              transparent
              opacity={0.9}
            />
          </mesh>
          <mesh position={[0.24, 0, 0]}>
            <planeGeometry args={[0.36, 0.44]} />
            <meshBasicMaterial color="#FFF6D6" transparent opacity={0.9} />
          </mesh>
        </group>
      ))}

      {/* Expanding cerulean materialization rings */}
      {[0, 1, 2].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ringRefs.current[idx] = el;
          }}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.82, 0.92, 48]} />
          <meshBasicMaterial
            color={idx % 2 === 0 ? '#7DD3FC' : '#FDE68A'}
            side={THREE.DoubleSide}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Rushing golden & blue temporal particles flying past camera inside the vortex */
function VortexParticles({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const COUNT = 550;
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const palette = ['#60A5FA', '#93C5FD', '#FFFFFF', '#F59E0B', '#FDE68A'];
    const c = new THREE.Color();
    for (let i = 0; i < COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 1.6 + Math.random() * 3.8;
      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = Math.sin(angle) * r;
      pos[i * 3 + 2] = -Math.random() * 54;
      c.set(palette[Math.floor(Math.random() * palette.length)]);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame((_, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const p = progressRef.current;
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const zSpeed = p < 0.7 ? 26 + p * 22 : THREE.MathUtils.lerp(42, 4, (p - 0.7) / 0.3);
    const swirl = delta * (1.2 + (1 - p) * 1.1);
    const cosS = Math.cos(swirl);
    const sinS = Math.sin(swirl);

    for (let i = 0; i < COUNT; i++) {
      const x = attr.getX(i);
      const y = attr.getY(i);
      let z = attr.getZ(i) + delta * zSpeed;
      if (z > 4) z = -52;
      attr.setXYZ(i, x * cosS - y * sinS, x * sinS + y * cosS, z);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.14}
        vertexColors
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

function TardisCameraRig({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const { camera } = useThree();

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const persp = camera as THREE.PerspectiveCamera;

    const turbulence = (1 - THREE.MathUtils.smoothstep(p, 0.62, 0.85));
    persp.position.x = Math.sin(t * 1.45) * 0.45 * turbulence;
    persp.position.y = Math.cos(t * 1.15) * 0.32 * turbulence;
    persp.rotation.z = Math.sin(t * 0.9) * 0.16 * turbulence;

    const targetFov = THREE.MathUtils.lerp(66, 52, THREE.MathUtils.smoothstep(p, 0.65, 0.9));
    persp.fov = THREE.MathUtils.lerp(persp.fov, targetFov, 0.08);
    persp.updateProjectionMatrix();
  });

  return null;
}

export function TardisWarpScene({ progressRef }: WarpSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 2.2], fov: 66, near: 0.1, far: 120 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#020817']} />
      <ambientLight intensity={0.75} color="#93C5FD" />
      <pointLight position={[3, 4, 2]} intensity={32} color="#60A5FA" />
      <pointLight position={[-4, -2, -6]} intensity={28} color="#F59E0B" />
      <pointLight position={[0, 2, -2]} intensity={14} color="#FFFFFF" />
      <TardisCameraRig progressRef={progressRef} />
      <VolumetricVortex progressRef={progressRef} />
      <VortexParticles progressRef={progressRef} />
      <ProceduralTardis progressRef={progressRef} />
    </Canvas>
  );
}
