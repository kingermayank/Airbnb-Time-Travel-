/**
 * Bespoke 3D Doctor Strange Time Stone / Mirror Dimension warp sequence (React Three Fiber + GLSL).
 *
 * Choreography across normalized progress (0 -> 1):
 * - 0.00 -> 0.28: Emerald & gold Eldritch mandalas unfurl from center; Mirror Dimension crystal
 *                 shards detach and begin folding space around the central aperture.
 * - 0.28 -> 0.72: Time-scrubbing acceleration — nested sacred-geometry seals spin in opposing
 *                 directions, sling-ring sparks spiral tangentially, and the destination image
 *                 clarifies inside the central Eye of Agamotto portal.
 * - 0.72 -> 1.00: Gimbal astrolabe rings lock into perfect alignment; Mirror Dimension folds
 *                 inward into a luminous emerald-gold convergence flash.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WarpSceneProps } from './types';

/** Generate crisp procedural sacred-geometry Eldritch mandala texture on offscreen canvas */
function createMandalaTexture(variant: 'emerald' | 'gold'): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const primary = variant === 'emerald' ? '#34D399' : '#FBBF24';
  const bright = variant === 'emerald' ? '#D1FAE5' : '#FEF3C7';
  const glow = variant === 'emerald' ? 'rgba(16, 185, 129, 0.85)' : 'rgba(245, 158, 11, 0.85)';

  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = primary;

  // Concentric rings
  const radii = variant === 'emerald' ? [470, 442, 360, 344, 240] : [458, 396, 310, 224, 170];
  radii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.lineWidth = idx === 0 || idx === 2 ? 4.5 : 2.2;
    ctx.strokeStyle = idx === 0 ? bright : primary;
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Interlocking sacred geometry polygons (squares / octagram / hexagram)
  const polyCount = variant === 'emerald' ? 3 : 2;
  const sides = variant === 'emerald' ? 4 : 6;
  const polyRadius = variant === 'emerald' ? 440 : 394;

  for (let p = 0; p < polyCount; p++) {
    ctx.save();
    ctx.rotate((p * Math.PI) / (sides * polyCount / 2));
    ctx.beginPath();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = p === 0 ? bright : primary;
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const x = Math.cos(a) * polyRadius;
      const y = Math.sin(a) * polyRadius;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Arcane tick marks & geometric rune glyphs around outer ring
  const glyphCount = variant === 'emerald' ? 36 : 24;
  const rInner = variant === 'emerald' ? 366 : 318;
  const rOuter = variant === 'emerald' ? 434 : 386;

  for (let i = 0; i < glyphCount; i++) {
    const a = (i / glyphCount) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);

    // Radial tick
    ctx.beginPath();
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.6;
    ctx.strokeStyle = i % 3 === 0 ? bright : primary;
    ctx.moveTo(rInner, 0);
    ctx.lineTo(rInner + 14, 0);
    ctx.moveTo(rOuter - 12, 0);
    ctx.lineTo(rOuter, 0);
    ctx.stroke();

    // Stylized geometric rune stroke between rings
    const mid = (rInner + rOuter) / 2;
    ctx.beginPath();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = bright;
    const pattern = i % 4;
    if (pattern === 0) {
      ctx.moveTo(mid - 14, -10);
      ctx.lineTo(mid + 14, 0);
      ctx.lineTo(mid - 14, 10);
      ctx.moveTo(mid, -12);
      ctx.lineTo(mid, 12);
    } else if (pattern === 1) {
      ctx.arc(mid, 0, 10, 0, Math.PI * 2);
      ctx.moveTo(mid - 15, 0);
      ctx.lineTo(mid + 15, 0);
    } else if (pattern === 2) {
      ctx.moveTo(mid - 12, -11);
      ctx.lineTo(mid + 12, 11);
      ctx.moveTo(mid - 12, 11);
      ctx.lineTo(mid + 12, -11);
      ctx.moveTo(mid - 14, 0);
      ctx.lineTo(mid + 14, 0);
    } else {
      ctx.moveTo(mid - 12, -8);
      ctx.lineTo(mid + 12, -8);
      ctx.lineTo(mid - 8, 8);
      ctx.lineTo(mid + 12, 8);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Inner compass star rays
  const rays = 12;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.2;
    ctx.strokeStyle = primary;
    ctx.moveTo(Math.cos(a) * 180, Math.sin(a) * 180);
    ctx.lineTo(Math.cos(a) * 340, Math.sin(a) * 340);
    ctx.stroke();
  }

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.anisotropy = 8;
  return texture;
}

const PORTAL_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uClarity;
  uniform float uHasTexture;
  uniform sampler2D uImage;
  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r > 1.0) discard;

    // Swirling temporal distortion that settles to clear destination preview
    float swirlStrength = (1.0 - uClarity) * 4.2 * (1.0 - r * 0.45);
    float angle = atan(centered.y, centered.x) + swirlStrength * (1.0 - r);
    vec2 warpedUv = vec2(cos(angle), sin(angle)) * r * 0.5 + 0.5;

    // Fallback luminous emerald-gold mystic vortex when texture is unavailable
    float ringWave = sin(r * 16.0 - uTime * 4.0) * 0.5 + 0.5;
    float spiral = sin(angle * 5.0 + r * 10.0 - uTime * 3.5) * 0.5 + 0.5;
    vec3 fallbackCol = mix(vec3(0.02, 0.14, 0.10), vec3(0.10, 0.78, 0.52), ringWave * 0.7);
    fallbackCol += vec3(0.98, 0.76, 0.24) * spiral * 0.42;

    vec3 imgCol = texture2D(uImage, clamp(warpedUv, 0.01, 0.99)).rgb;
    vec3 baseCol = mix(fallbackCol, imgCol, uHasTexture * (0.28 + uClarity * 0.72));

    // Emerald & gold mystic rim glow
    float rim = smoothstep(0.68, 0.98, r);
    vec3 rimCol = mix(vec3(0.14, 0.92, 0.58), vec3(1.0, 0.80, 0.30), sin(angle * 3.0 + uTime * 2.0) * 0.5 + 0.5);
    vec3 col = baseCol + rimCol * rim * 1.45;

    // Soft outer feather
    float alpha = smoothstep(1.0, 0.88, r);
    gl_FragColor = vec4(col, alpha);
  }
`;

function CentralPortalDisc({
  progressRef,
  listingImage,
}: {
  progressRef: React.MutableRefObject<number>;
  listingImage: string;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const [loadedTex, setLoadedTex] = useState<THREE.Texture | null>(null);

  // Create a 1x1 dummy texture so sampler2D is always bound cleanly
  const fallbackTex = useMemo(() => {
    const data = new Uint8Array([10, 40, 30, 255]);
    const t = new THREE.DataTexture(data, 1, 1);
    t.needsUpdate = true;
    return t;
  }, []);

  useEffect(() => {
    if (!listingImage) return;
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      listingImage,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        setLoadedTex(tex);
      },
      undefined,
      () => {
        // CORS or load error — shader seamlessly displays emerald-gold mystic vortex
      },
    );
    return () => {
      cancelled = true;
    };
  }, [listingImage]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uClarity: { value: 0 },
      uHasTexture: { value: 0 },
      uImage: { value: fallbackTex },
    }),
    [fallbackTex],
  );

  useEffect(() => {
    if (matRef.current && loadedTex) {
      matRef.current.uniforms.uImage.value = loadedTex;
      matRef.current.uniforms.uHasTexture.value = 1;
    }
  }, [loadedTex]);

  useFrame((state) => {
    const p = progressRef.current;
    const clarity = THREE.MathUtils.smoothstep(p, 0.25, 0.84);
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      matRef.current.uniforms.uClarity.value = clarity;
    }
    if (meshRef.current) {
      const openScale = THREE.MathUtils.smoothstep(p, 0.04, 0.34);
      const finalZoom = 1 + THREE.MathUtils.smoothstep(p, 0.78, 0.98) * 2.2;
      meshRef.current.scale.setScalar((0.15 + openScale * 1.45) * finalZoom);
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, -2.1]}>
      <circleGeometry args={[1.15, 64]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={PORTAL_VERTEX_SHADER}
        fragmentShader={PORTAL_FRAGMENT_SHADER}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

/** Stacked concentric Eldritch mandala seals rotating in opposing directions */
function EldritchMandalaStack({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const emeraldTex = useMemo(() => createMandalaTexture('emerald'), []);
  const goldTex = useMemo(() => createMandalaTexture('gold'), []);

  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);

  const layers = useMemo(
    () => [
      { z: -1.4, size: 4.9, tex: emeraldTex, dir: 1, baseSpeed: 0.45, opacity: 0.88 },
      { z: -2.0, size: 3.9, tex: goldTex, dir: -1, baseSpeed: 0.72, opacity: 0.86 },
      { z: -2.8, size: 6.2, tex: emeraldTex, dir: -1, baseSpeed: 0.32, opacity: 0.56 },
      { z: -3.8, size: 7.8, tex: goldTex, dir: 1, baseSpeed: 0.22, opacity: 0.38 },
    ],
    [emeraldTex, goldTex],
  );

  useFrame((_, delta) => {
    const p = progressRef.current;
    // Accelerate during time scrub, then lock sharply as convergence hits
    const scrubBoost = 1 + Math.sin(Math.min(1, p / 0.82) * Math.PI) * 3.8;
    const unfurl = THREE.MathUtils.smoothstep(p, 0.0, 0.26);
    const convergence = THREE.MathUtils.smoothstep(p, 0.80, 0.98);

    ringRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const cfg = layers[idx];
      mesh.rotation.z += delta * cfg.baseSpeed * cfg.dir * scrubBoost;
      const s = (0.2 + unfurl * 0.8) * (1 + convergence * (idx % 2 === 0 ? 0.9 : -0.35));
      mesh.scale.setScalar(Math.max(0.05, s));
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = cfg.opacity * unfurl * (1 - convergence * 0.45);
    });
  });

  return (
    <group>
      {layers.map((layer, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ringRefs.current[idx] = el;
          }}
          position={[0, 0, layer.z]}
        >
          <planeGeometry args={[layer.size, layer.size]} />
          <meshBasicMaterial
            map={layer.tex}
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

/** 3D Eye of Agamotto gimbal rings that orbit on 3 axes then snap into alignment */
function AstrolabeGimbals({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const r3 = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const align = THREE.MathUtils.smoothstep(p, 0.68, 0.88);
    const spin = 1 - align;

    if (r1.current) {
      r1.current.rotation.x = THREE.MathUtils.lerp(Math.sin(t * 1.4) * 1.1, 0, align);
      r1.current.rotation.y = THREE.MathUtils.lerp(t * 1.2, 0, align);
      r1.current.rotation.z = t * (0.6 + spin * 1.1);
    }
    if (r2.current) {
      r2.current.rotation.x = THREE.MathUtils.lerp(Math.cos(t * 1.25) * 1.2, 0, align);
      r2.current.rotation.y = THREE.MathUtils.lerp(-t * 1.5, 0, align);
      r2.current.rotation.z = -t * (0.9 + spin * 1.3);
    }
    if (r3.current) {
      r3.current.rotation.x = THREE.MathUtils.lerp(Math.sin(t * 0.9 + 1.2) * 0.9, 0, align);
      r3.current.rotation.y = THREE.MathUtils.lerp(t * 0.85, 0, align);
    }
  });

  return (
    <group position={[0, 0, -2.0]}>
      <mesh ref={r1}>
        <torusGeometry args={[2.15, 0.028, 12, 96]} />
        <meshBasicMaterial color="#34D399" transparent opacity={0.9} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={r2}>
        <torusGeometry args={[2.55, 0.022, 12, 96]} />
        <meshBasicMaterial color="#FBBF24" transparent opacity={0.85} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={r3}>
        <torusGeometry args={[1.78, 0.02, 12, 96]} />
        <meshBasicMaterial color="#A7F3D0" transparent opacity={0.8} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

/** Floating Mirror Dimension crystalline shards folding inward around the mandala */
function MirrorDimensionShards({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const COUNT = 34;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const shards = useMemo(() => {
    const palette = ['#10B981', '#34D399', '#F59E0B', '#FDE68A', '#065F46'];
    return Array.from({ length: COUNT }, (_, i) => {
      const angle = (i / COUNT) * Math.PI * 2;
      const ring = i % 2 === 0 ? 3.5 : 5.1;
      return {
        baseAngle: angle,
        radius: ring + (Math.random() - 0.5) * 0.9,
        z: -1.5 - Math.random() * 5.0,
        sx: 0.22 + Math.random() * 0.42,
        sy: 0.36 + Math.random() * 0.65,
        sz: 0.06 + Math.random() * 0.08,
        rotSpeed: (Math.random() - 0.5) * 2.2,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.25 + Math.random() * 0.45),
        color: new THREE.Color(palette[i % palette.length]),
      };
    });
  }, []);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const foldIn = THREE.MathUtils.smoothstep(p, 0.65, 0.96);
    const spread = THREE.MathUtils.smoothstep(p, 0.05, 0.35);

    for (let i = 0; i < COUNT; i++) {
      const s = shards[i];
      const angle = s.baseAngle + t * s.orbitSpeed * (1 + p * 2.0);
      const r = s.radius * (0.75 + spread * 0.35) * (1 - foldIn * 0.62);
      dummy.position.set(
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        s.z + foldIn * 3.4,
      );
      dummy.rotation.set(
        t * s.rotSpeed,
        t * s.rotSpeed * 0.7 + angle,
        angle + Math.PI / 4,
      );
      const scaleFade = 1 - THREE.MathUtils.smoothstep(p, 0.88, 1.0) * 0.5;
      dummy.scale.set(s.sx * scaleFade, s.sy * scaleFade, s.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, s.color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        roughness={0.12}
        metalness={0.82}
        emissive="#064E3B"
        emissiveIntensity={0.7}
        transparent
        opacity={0.78}
      />
    </instancedMesh>
  );
}

/** Golden-emerald sling-ring sparks spiraling off the mandala rim */
function EldritchSparks({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const COUNT = 380;
  const pointsRef = useRef<THREE.Points>(null);

  const meta = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const angles = new Float32Array(COUNT);
    const radii = new Float32Array(COUNT);
    const speeds = new Float32Array(COUNT);
    const palette = ['#34D399', '#A7F3D0', '#FBBF24', '#FDE68A', '#FFFFFF'];
    const c = new THREE.Color();

    for (let i = 0; i < COUNT; i++) {
      angles[i] = Math.random() * Math.PI * 2;
      radii[i] = 1.6 + Math.random() * 2.8;
      speeds[i] = 0.8 + Math.random() * 1.9;
      positions[i * 3] = Math.cos(angles[i]) * radii[i];
      positions[i * 3 + 1] = Math.sin(angles[i]) * radii[i];
      positions[i * 3 + 2] = -2.2 + (Math.random() - 0.5) * 3.5;

      c.set(palette[Math.floor(Math.random() * palette.length)]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    return { positions, colors, angles, radii, speeds };
  }, []);

  useFrame((_, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const p = progressRef.current;
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const spinBoost = 1 + Math.sin(Math.min(1, p / 0.85) * Math.PI) * 3.2;

    for (let i = 0; i < COUNT; i++) {
      meta.angles[i] += delta * meta.speeds[i] * spinBoost;
      meta.radii[i] += delta * (0.45 + p * 1.2);
      if (meta.radii[i] > 5.8) {
        meta.radii[i] = 1.55 + Math.random() * 0.45;
      }
      const x = Math.cos(meta.angles[i]) * meta.radii[i];
      const y = Math.sin(meta.angles[i]) * meta.radii[i];
      const z = attr.getZ(i);
      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[meta.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[meta.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.095}
        vertexColors
        transparent
        opacity={0.9}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

function TimeStoneCameraRig({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const { camera } = useThree();

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const persp = camera as THREE.PerspectiveCamera;

    // Slow hypnotic push-in toward the Eye of Agamotto portal
    const push = THREE.MathUtils.smoothstep(p, 0.0, 0.85);
    const plunge = THREE.MathUtils.smoothstep(p, 0.82, 1.0);
    persp.position.z = THREE.MathUtils.lerp(4.4, 2.2, push) - plunge * 2.8;
    persp.position.x = Math.sin(t * 0.7) * 0.16 * (1 - plunge);
    persp.position.y = Math.cos(t * 0.6) * 0.12 * (1 - plunge);
    persp.rotation.z = Math.sin(t * 0.45) * 0.06 * (1 - plunge);
  });

  return null;
}

export function TimeStoneWarpScene({ progressRef, listingImage }: WarpSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.4], fov: 56, near: 0.1, far: 100 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#020B08']} />
      <ambientLight intensity={0.6} color="#A7F3D0" />
      <pointLight position={[0, 0, 2]} intensity={24} color="#34D399" />
      <pointLight position={[3, 3, -1]} intensity={18} color="#F59E0B" />
      <pointLight position={[-3, -2, -2]} intensity={14} color="#10B981" />
      <TimeStoneCameraRig progressRef={progressRef} />
      <CentralPortalDisc progressRef={progressRef} listingImage={listingImage} />
      <EldritchMandalaStack progressRef={progressRef} />
      <AstrolabeGimbals progressRef={progressRef} />
      <MirrorDimensionShards progressRef={progressRef} />
      <EldritchSparks progressRef={progressRef} />
    </Canvas>
  );
}
