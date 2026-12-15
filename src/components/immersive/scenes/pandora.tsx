import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Sparkles } from '@react-three/drei';
import { Drift, Lamp, Reflections, SkyDome, Water, rng } from '../kit';
import { mottled, rock, weave, painted, bumpNoise } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Floating Mountain Bungalow, Pandora, 2154 CE.
 * A woven platform among floating mountains at dusk. A hammock bed under a
 * woven canopy, a spring-fed pool, a rope bridge, and leaves that glow as
 * the light goes. A ringed gas giant hangs low in the sky.
 */

function FloatingMountain({ position, scale = 1, seed = 1, grassMat, rockMat, falls = false }: {
  position: Vec3;
  scale?: number;
  seed?: number;
  grassMat: THREE.Material;
  rockMat: THREE.Material;
  falls?: boolean;
}) {
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(10, 26, 18, 8);
    g.rotateX(Math.PI);
    const p = g.attributes.position as THREE.BufferAttribute;
    const r = rng(seed);
    const offsets = Array.from({ length: 64 }, () => r());
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const k = offsets[i % 64];
      const bump = 1 + (k - 0.5) * 0.35 + Math.sin(y * 0.6 + seed) * 0.08;
      p.setXYZ(i, x * bump, y, z * bump);
    }
    g.computeVertexNormals();
    return g;
  }, [seed]);
  const fallTex = useMemo(() => {
    const t = bumpNoise(6, 99).clone();
    t.repeat.set(1, 4);
    t.needsUpdate = true;
    return t;
  }, []);
  useFrame((_, dt) => {
    fallTex.offset.y += dt * 0.6;
  });
  return (
    <Drift amount={0.6 * scale} speed={0.15} phase={seed}>
      <group position={position} scale={scale}>
        <mesh geometry={geo} position={[0, -13, 0]} material={rockMat} castShadow />
        <mesh position={[0, 0.2, 0]} scale={[1, 0.22, 1]} material={grassMat}>
          <sphereGeometry args={[10.8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * Math.PI * 2 + seed;
          return (
            <mesh key={i} position={[Math.cos(a) * 5.5, 3.2, Math.sin(a) * 5.5]} material={grassMat}>
              <sphereGeometry args={[2.4, 10, 8]} />
            </mesh>
          );
        })}
        {falls && (
          <mesh position={[9.5, -14, 0]} rotation-y={Math.PI / 2}>
            <planeGeometry args={[2.5, 30]} />
            <meshBasicMaterial color="#e6f6ff" alphaMap={fallTex} transparent opacity={0.65} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </Drift>
  );
}

function GlowPlant({ position, color, height = 1.2, seed = 0 }: { position: Vec3; color: string; height?: number; seed?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = 0.85 + Math.sin(clock.elapsedTime * 1.4 + seed) * 0.15;
    ref.current.children.forEach((c) => {
      const mat = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (mat && 'opacity' in mat && mat.transparent) mat.opacity = s;
    });
  });
  const stems = [0, 1, 2, 3];
  return (
    <group position={position} ref={ref}>
      {stems.map((i) => {
        const a = (i / stems.length) * Math.PI * 2 + seed;
        const lean = 0.25;
        return (
          <group key={i} rotation={[Math.sin(a) * lean, 0, Math.cos(a) * lean]}>
            <mesh position={[0, height / 2, 0]}>
              <cylinderGeometry args={[0.02, 0.04, height, 5]} />
              <meshStandardMaterial color="#2c3b3a" emissive={color} emissiveIntensity={0.35} />
            </mesh>
            <mesh position={[0, height, 0]}>
              <sphereGeometry args={[0.1, 10, 8]} />
              <meshBasicMaterial color={color} transparent opacity={1} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Bridge({ from, to, sag = 1.6, plank, rope }: { from: Vec3; to: Vec3; sag?: number; plank: THREE.Material; rope: THREE.Material }) {
  const items = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const n = 40;
    const out: { p: THREE.Vector3; ry: number; rx: number }[] = [];
    const dir = b.clone().sub(a);
    const ry = Math.atan2(dir.x, dir.z);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      const slope = (Math.cos(t * Math.PI) * sag * Math.PI - (b.y - a.y)) / dir.length();
      out.push({ p, ry, rx: slope });
    }
    return out;
  }, [from, to, sag]);
  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} position={it.p} rotation={[it.rx, it.ry, 0]} rotation-order="YXZ" material={plank} castShadow>
          <boxGeometry args={[1.4, 0.06, 0.26]} />
        </mesh>
      ))}
      {[-0.75, 0.75].map((side) => (
        <group key={side}>
          {items.map((it, i) =>
            i % 2 === 0 && i < items.length - 1 ? (
              <mesh
                key={i}
                position={[it.p.x + Math.cos(it.ry) * side, it.p.y + 0.9, it.p.z - Math.sin(it.ry) * side]}
                rotation={[it.rx, it.ry, 0]}
                rotation-order="YXZ"
                material={rope}
              >
                <boxGeometry args={[0.04, 0.04, 0.6]} />
              </mesh>
            ) : null,
          )}
        </group>
      ))}
    </group>
  );
}

/** Turns the open side of the canopy toward the bridge and the arrival spot. */
const CANOPY_ROT = Math.PI;

export default function PandoraScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const deck = weave('#7b5a3a', 0.25, 28).clone();
    deck.repeat.set(4, 4);
    deck.needsUpdate = true;
    return {
      deck: new THREE.MeshStandardMaterial({ map: deck, roughness: 0.9 }),
      canopy: new THREE.MeshStandardMaterial({ map: weave('#8a6a44', 0.3, 36), roughness: 0.95, side: THREE.DoubleSide }),
      hammock: new THREE.MeshStandardMaterial({ map: weave('#d9c49a', 0.2, 40), roughness: 0.9, side: THREE.DoubleSide }),
      rope: new THREE.MeshStandardMaterial({ color: '#7a6040', roughness: 1 }),
      plank: new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: 0.9 }),
      bark: new THREE.MeshStandardMaterial({ map: rock('#5a4a3a', '#2c241c', 4), roughness: 1 }),
      rockMat: new THREE.MeshStandardMaterial({ map: rock('#7a7a72', '#3c3a36', 6), roughness: 1 }),
      grass: new THREE.MeshStandardMaterial({ map: mottled('#2f6b3a', 0.3, 5, 4), roughness: 1, emissive: '#0a2a1a', emissiveIntensity: 0.4 }),
      leaf: new THREE.MeshStandardMaterial({ color: '#1f5a3a', roughness: 0.8, emissive: '#0b4a5a', emissiveIntensity: 0.5, side: THREE.DoubleSide }),
      stone: new THREE.MeshStandardMaterial({ color: '#6d6a64', roughness: 0.9 }),
    };
  }, []);

  const planet = useMemo(
    () =>
      painted('pandora-planet', 512, 256, (ctx, w, h) => {
        const bands = ['#7aa6c9', '#a7c6d9', '#5f88b1', '#c6d7e0', '#6a95bd', '#93b7cf'];
        for (let y = 0; y < h; y++) {
          ctx.fillStyle = bands[Math.floor((y / h) * 14 + Math.sin(y * 0.15) * 0.8) % bands.length];
          ctx.fillRect(0, y, w, 1);
        }
      }),
    [],
  );

  const plants = useMemo(() => {
    const r = rng(8);
    const colors = ['#4ff0ff', '#ff5fd2', '#7cff8f', '#6f8cff'];
    return Array.from({ length: 22 }, (_, i) => {
      const a = r() * Math.PI * 2;
      const d = 4.4 + r() * 1.2;
      return { p: [Math.cos(a) * d, 0, Math.sin(a) * d] as Vec3, c: colors[i % colors.length], h: 0.6 + r() * 1.2, seed: r() * 10 };
    }).filter((p) => !(p.p[2] > 2 && Math.abs(p.p[0]) < 1.4));
  }, []);

  const mountains: { p: Vec3; s: number; seed: number; falls?: boolean }[] = [
    { p: [-40, -6, -70], s: 1.6, seed: 2, falls: true },
    { p: [60, 18, -110], s: 2.2, seed: 5 },
    { p: [-90, 30, 40], s: 2.6, seed: 7, falls: true },
    { p: [30, 26, 34], s: 0.8, seed: 9 },
    { p: [110, -10, 20], s: 1.8, seed: 11 },
    { p: [-20, 50, -180], s: 3.2, seed: 13 },
    { p: [0, -40, 90], s: 2.4, seed: 15 },
  ];

  return (
    <>
      <SkyDome top="#1c2a5a" horizon="#e08a7a" bottom="#1a3a4a" sunDir={[-0.6, 0.05, -0.8]} sunColor="#ffb08a" sunSize={2} glow={1.6} stars={0.4} />
      <fog attach="fog" args={['#56607a', 40, 420]} />
      <hemisphereLight args={['#6a7ab8', '#20403a', 0.55]} />
      <directionalLight position={[-30, 8, -40]} intensity={1.4} color="#ffb08a" />
      <Reflections color="#9fd6ff" intensity={0.35} />

      {/* Gas giant and its ring */}
      <group position={[160, 140, -400]} rotation-z={0.35}>
        <mesh>
          <sphereGeometry args={[90, 48, 24]} />
          <meshBasicMaterial map={planet} fog={false} />
        </mesh>
        <mesh rotation-x={Math.PI / 2.2}>
          <ringGeometry args={[110, 150, 96]} />
          <meshBasicMaterial color="#cfd9e6" transparent opacity={0.35} side={THREE.DoubleSide} fog={false} />
        </mesh>
      </group>

      {/* Cloud sea far below */}
      <Water size={[4000, 4000]} position={[0, -70, 0]} color="#c7c3d6" roughness={0.9} repeat={60} speed={0.004} bump={0.4} />
      {mountains.map((mt) => (
        <FloatingMountain key={mt.seed} position={mt.p} scale={mt.s} seed={mt.seed} grassMat={m.grass} rockMat={m.rockMat} falls={mt.falls && !lite} />
      ))}

      {/* The tree that holds the bungalow */}
      <mesh position={[0, -14, -2]} material={m.bark} castShadow>
        <cylinderGeometry args={[1.6, 3.2, 28, 16]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 2.4, -1.2, -2 + Math.sin(a) * 2.4]} rotation={[Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]} material={m.bark}>
            <cylinderGeometry args={[0.25, 0.6, 5, 8]} />
          </mesh>
        );
      })}

      {/* Woven platform and canopy */}
      <mesh position={[0, -0.15, 0]} material={m.deck} receiveShadow castShadow>
        <cylinderGeometry args={[5.6, 5.2, 0.3, 48]} />
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation-x={Math.PI / 2} material={m.rope}>
        <torusGeometry args={[5.6, 0.08, 6, 64]} />
      </mesh>
      <mesh position={[0, 0, -1]} rotation-y={CANOPY_ROT} material={m.canopy} castShadow receiveShadow>
        <sphereGeometry args={[4.4, 40, 20, 0, Math.PI * 1.25, 0, Math.PI / 2]} />
      </mesh>
      {/* Hanging leaf curtains at the canopy edge */}
      {Array.from({ length: 9 }, (_, i) => {
        // Same angle convention as three's SphereGeometry, then the canopy's turn.
        const phi = (i / 8) * Math.PI * 1.25;
        const bx = -Math.cos(phi) * 4.3;
        const bz = Math.sin(phi) * 4.3;
        const x = bx * Math.cos(CANOPY_ROT) + bz * Math.sin(CANOPY_ROT);
        const z = -bx * Math.sin(CANOPY_ROT) + bz * Math.cos(CANOPY_ROT);
        return (
          <Drift key={i} amount={0.05} speed={0.6} phase={i}>
            <mesh position={[x, 0.9, -1 + z]} rotation-y={Math.atan2(x, z)} material={m.leaf}>
              <planeGeometry args={[0.5, 1.6]} />
            </mesh>
          </Drift>
        );
      })}

      {/* Hammock bed under the canopy */}
      <group position={[-1.2, 1.4, -2.6]} rotation-y={0.5}>
        <mesh rotation-z={Math.PI} scale={[1, 0.6, 1]} material={m.hammock} castShadow>
          <torusGeometry args={[1.1, 0.42, 8, 24, Math.PI]} />
        </mesh>
        <RoundedBox args={[1.9, 0.1, 0.8]} radius={0.04} position={[0, -0.55, 0]} material={m.hammock} castShadow />
        {[-1.1, 1.1].map((x) => (
          <mesh key={x} position={[x, 0.7, 0]} material={m.rope}>
            <cylinderGeometry args={[0.02, 0.02, 1.4, 6]} />
          </mesh>
        ))}
      </group>

      {/* Spring pool */}
      <group position={[2.4, 0, -1.4]}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.1, 0.12, Math.sin(a) * 1.1]} material={m.stone} castShadow>
              <dodecahedronGeometry args={[0.26, 0]} />
            </mesh>
          );
        })}
        <Water size={[2.1, 2.1]} position={[0, 0.1, 0]} color="#3aa6b5" roughness={0.03} repeat={2} speed={0.06} bump={0.03} />
        <pointLight position={[0, 0.3, 0]} color="#4ff0ff" intensity={3} distance={4} />
      </group>
      <Lamp position={[-2.6, 1.8, 0.8]} intensity={2.5} distance={6} color="#ffb87a" bulb={0.08} />

      {plants.map((p, i) => (
        <GlowPlant key={i} position={p.p} color={p.c} height={p.h} seed={p.seed} />
      ))}
      <Sparkles count={lite ? 40 : 120} scale={[24, 8, 24]} position={[0, 3, 0]} size={4} speed={0.25} color="#8ff7ff" opacity={0.8} />

      {/* Rope bridge to a small floating rock */}
      <Bridge from={[0, 0, 5.5]} to={[6, 1.5, 26]} sag={1.8} plank={m.plank} rope={m.rope} />
      <group position={[6, 1.4, 30]}>
        <mesh position={[0, -4, 0]} rotation-x={Math.PI} material={m.rockMat} castShadow>
          <coneGeometry args={[4, 9, 12]} />
        </mesh>
        <mesh position={[0, 0.3, 0]} scale={[1, 0.25, 1]} material={m.grass}>
          <sphereGeometry args={[4.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <GlowPlant position={[1, 0.6, 1]} color="#ff5fd2" height={1.6} seed={3} />
        <GlowPlant position={[-1.5, 0.6, -0.5]} color="#4ff0ff" height={2} seed={6} />
      </group>
    </>
  );
}
