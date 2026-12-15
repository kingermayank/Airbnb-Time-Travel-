import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Sparkles } from '@react-three/drei';
import { Drift, Reflections, SkyDome, Sun, Terrain, Water, hills, rng } from '../kit';
import { Block } from '../rooms';
import { marble, mottled, weave } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Crystal Villa, Atlantis, c. 9600 BCE.
 * A marble terrace above the harbour with a tiered fountain, a colonnade and a
 * breakfast loggia. Curved stairs run down to the boat landing. Across the
 * water the ringed city rises to its glowing crystal spire.
 */

const T = 4; // terrace height above the water

function Column({ position, height = 4.2, material }: { position: Vec3; height?: number; material: THREE.Material }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.12, 0]} material={material} castShadow receiveShadow>
        <boxGeometry args={[0.75, 0.24, 0.75]} />
      </mesh>
      <mesh position={[0, height / 2, 0]} material={material} castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.29, height - 0.5, 20]} />
      </mesh>
      <mesh position={[0, height - 0.2, 0]} material={material} castShadow>
        <cylinderGeometry args={[0.42, 0.28, 0.22, 20]} />
      </mesh>
      <mesh position={[0, height - 0.05, 0]} material={material} castShadow>
        <boxGeometry args={[0.85, 0.1, 0.85]} />
      </mesh>
    </group>
  );
}

function Spire({ position }: { position: Vec3 }) {
  const ref = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ref.current) ref.current.rotation.y = t * 0.15;
    if (halo.current) (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(t * 1.3) * 0.06;
  });
  return (
    <group position={position}>
      <mesh position={[0, 14, 0]}>
        <cylinderGeometry args={[10, 16, 28, 8]} />
        <meshStandardMaterial color="#f3efe6" roughness={0.6} />
      </mesh>
      <mesh ref={ref} position={[0, 52, 0]} scale={[1, 3.2, 1]}>
        <octahedronGeometry args={[8, 0]} />
        <meshPhysicalMaterial color="#9ff3ff" emissive="#5fe0ff" emissiveIntensity={1.2} roughness={0.05} transmission={0.4} thickness={2} />
      </mesh>
      <mesh ref={halo} position={[0, 52, 0]}>
        <sphereGeometry args={[26, 24, 16]} />
        <meshBasicMaterial color="#7fe9ff" transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight position={[0, 52, 0]} color="#7fe9ff" intensity={4000} distance={260} decay={2} />
    </group>
  );
}

/** The ringed city: concentric islands with white houses, seen across the water. */
function RingCity({ position }: { position: Vec3 }) {
  const houses = useMemo(() => {
    const r = rng(31);
    const out: { p: Vec3; s: Vec3; ry: number }[] = [];
    [60, 110].forEach((ring, k) => {
      const n = k === 0 ? 50 : 80;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.05;
        const d = ring + (r() - 0.5) * 12;
        out.push({ p: [Math.cos(a) * d, 3 + r() * 4, Math.sin(a) * d], s: [5 + r() * 6, 4 + r() * 8, 5 + r() * 6], ry: -a });
      }
    });
    return out;
  }, []);
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f1ece2', roughness: 0.7 }), []);
  const roof = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b56a45', roughness: 0.8 }), []);
  const green = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7d9a5a', roughness: 1 }), []);
  return (
    <group position={position}>
      {[60, 110].map((ring) => (
        <mesh key={ring} rotation-x={-Math.PI / 2} position={[0, 2.5, 0]} material={green}>
          <ringGeometry args={[ring - 14, ring + 14, 96]} />
        </mesh>
      ))}
      {[60, 110].map((ring) => (
        <mesh key={`w${ring}`} position={[0, 1.2, 0]} material={white}>
          <cylinderGeometry args={[ring + 14, ring + 14, 2.6, 96, 1, true]} />
        </mesh>
      ))}
      {houses.map((h, i) => (
        <group key={i} position={h.p} rotation-y={h.ry}>
          <mesh material={white}>
            <boxGeometry args={h.s} />
          </mesh>
          <mesh position={[0, h.s[1] / 2 + 0.1, 0]} material={roof}>
            <boxGeometry args={[h.s[0] + 0.4, 0.3, h.s[2] + 0.4]} />
          </mesh>
        </group>
      ))}
      <Spire position={[0, 0, 0]} />
    </group>
  );
}

const mountains = (() => {
  const h = hills(50, 0.006, 12);
  return (x: number, z: number) => {
    const d = z + 120; // mountains behind the villa (to the north)
    return d < 0 ? Math.max(-6, h(x, z) + -d * 0.25) : -8;
  };
})();

export default function AtlantisScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const floor = marble('#f6f2ea', '#c7bcab', 7).clone();
    floor.repeat.set(4, 3);
    floor.needsUpdate = true;
    return {
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.18 }),
      marble: new THREE.MeshStandardMaterial({ map: marble('#f3efe8', '#cfc4b4', 2), roughness: 0.3 }),
      bronze: new THREE.MeshStandardMaterial({ color: '#a2763d', metalness: 0.85, roughness: 0.35 }),
      linen: new THREE.MeshStandardMaterial({ map: weave('#f4efe2', 0.05), roughness: 0.9, side: THREE.DoubleSide }),
      cushion: new THREE.MeshStandardMaterial({ map: weave('#2f7f8c', 0.1), roughness: 0.9 }),
      cypress: new THREE.MeshStandardMaterial({ color: '#2f4a2a', roughness: 0.9 }),
      olive: new THREE.MeshStandardMaterial({ color: '#7c8a55', roughness: 0.9 }),
      trunk: new THREE.MeshStandardMaterial({ color: '#6b5640', roughness: 1 }),
      hull: new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.7 }),
      rock: mottled('#a99b84', 0.2, 6, 9),
    };
  }, []);

  const stairs = useMemo(() => {
    const out: { p: Vec3; ry: number }[] = [];
    const steps = 20;
    for (let i = 0; i < steps; i++) {
      const a = Math.PI * 0.05 + (i / steps) * Math.PI * 0.7;
      out.push({ p: [Math.cos(a) * 6.5 + 4, T - (i + 1) * (T / steps) + 0.1, Math.sin(a) * 6.5 + 6.5], ry: -a });
    }
    return out;
  }, []);

  const fruit = ['#e0702a', '#7a2d6a', '#e8c23a', '#c8382a', '#9bbf3a'];

  return (
    <>
      <SkyDome top="#3f86d8" horizon="#d7ecf2" bottom="#3a8aa0" sunDir={[0.5, 0.5, 0.7]} sunColor="#fff6e2" glow={0.9} />
      <fog attach="fog" args={['#cfe7ee', 120, 900]} />
      <hemisphereLight args={['#dff0ff', '#6fa6a8', 0.8]} />
      <Sun position={[18, 22, 26]} intensity={3.4} color="#fff3dc" shadows={!lite} extent={16} />
      <Reflections color="#f2fbff" intensity={0.55} />

      <Water size={[3000, 3000]} position={[0, 0, 0]} color="#1f9fb0" roughness={0.08} repeat={200} speed={0.02} bump={0.06} />
      <Terrain height={mountains} map={m.rock} color="#b7a98f" size={1200} segments={lite ? 80 : 140} repeat={80} position={[0, 0, -300]} />
      <RingCity position={[60, 0, 420]} />

      {/* Rock base under the terrace */}
      <mesh position={[0, T / 2 - 1, -2]} material={new THREE.MeshStandardMaterial({ map: m.rock, color: '#cbbfa8', roughness: 1 })} castShadow receiveShadow>
        <boxGeometry args={[22, T + 2, 20]} />
      </mesh>

      {/* Terrace floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, T + 0.01, -2]} material={m.floor} receiveShadow>
        <planeGeometry args={[22, 20]} />
      </mesh>

      {/* Villa wall to the north with arched doorways */}
      <Block size={[22, 6, 0.6]} position={[0, T + 3, -12]} material={m.marble} />
      {[-6, 0, 6].map((x) => (
        <group key={x}>
          <mesh position={[x, T + 1.6, -11.68]}>
            <planeGeometry args={[2.2, 3.2]} />
            <meshStandardMaterial color="#3a2f28" roughness={1} />
          </mesh>
          <mesh position={[x, T + 3.2, -11.68]}>
            <circleGeometry args={[1.1, 24, 0, Math.PI]} />
            <meshStandardMaterial color="#3a2f28" roughness={1} />
          </mesh>
        </group>
      ))}

      {/* Colonnade with an architrave and a linen awning over the loggia */}
      {[-9, -5, -1, 3, 7].map((x) => (
        <Column key={x} position={[x, T, -6]} material={m.marble} />
      ))}
      {[-6, -2, 2].map((z) => (
        <Column key={`e${z}`} position={[9.5, T, z]} material={m.marble} />
      ))}
      <Block size={[17.5, 0.5, 0.9]} position={[-0.8, T + 4.4, -6]} material={m.marble} />
      <Block size={[0.9, 0.5, 9]} position={[9.5, T + 4.4, -2]} material={m.marble} />
      <Drift amount={0.03} speed={0.5}>
        <mesh position={[-0.8, T + 4.3, -9]} rotation-x={-Math.PI / 2 + 0.12} material={m.linen} castShadow>
          <planeGeometry args={[17, 5.5]} />
        </mesh>
      </Drift>

      {/* Tiered fountain */}
      <group position={[-1, T, 1]}>
        <mesh position={[0, 0.3, 0]} material={m.marble} castShadow receiveShadow>
          <cylinderGeometry args={[2.4, 2.5, 0.6, 40, 1, true]} />
        </mesh>
        <Water round size={[4.8, 4.8]} position={[0, 0.45, 0]} color="#5cc6cf" roughness={0.04} repeat={3} speed={0.05} bump={0.03} />
        <mesh position={[0, 1.0, 0]} material={m.marble} castShadow>
          <cylinderGeometry args={[0.22, 0.35, 1.4, 16]} />
        </mesh>
        <mesh position={[0, 1.75, 0]} material={m.marble} castShadow>
          <cylinderGeometry args={[1.2, 0.5, 0.3, 32]} />
        </mesh>
        <mesh position={[0, 2.3, 0]} material={m.marble} castShadow>
          <cylinderGeometry args={[0.15, 0.22, 1.0, 12]} />
        </mesh>
        <mesh position={[0, 2.85, 0]} material={m.marble} castShadow>
          <cylinderGeometry args={[0.6, 0.3, 0.2, 24]} />
        </mesh>
        <mesh position={[0, 3.2, 0]} material={m.bronze}>
          <sphereGeometry args={[0.16, 16, 12]} />
        </mesh>
        <Sparkles count={40} scale={[2.6, 2.6, 2.6]} position={[0, 1.6, 0]} size={2.5} speed={0.6} color="#ffffff" opacity={0.6} />
      </group>

      {/* Breakfast loggia: oval table, chairs, fruit */}
      <group position={[-3.5, T, -8.6]}>
        <mesh position={[0, 0.76, 0]} scale={[1.5, 1, 0.9]} material={m.marble} castShadow receiveShadow>
          <cylinderGeometry args={[0.8, 0.8, 0.06, 40]} />
        </mesh>
        <mesh position={[0, 0.38, 0]} material={m.marble}>
          <cylinderGeometry args={[0.18, 0.3, 0.76, 16]} />
        </mesh>
        {[-1.6, 1.6].map((x) => (
          <group key={x} position={[x, 0, 0]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2}>
            <RoundedBox args={[0.55, 0.12, 0.55]} radius={0.04} position={[0, 0.46, 0]} material={m.cushion} castShadow />
            <Block size={[0.55, 0.6, 0.06]} position={[0, 0.8, -0.26]} material={m.bronze} />
            {[-0.24, 0.24].map((a) => (
              <Block key={a} size={[0.04, 0.42, 0.5]} position={[a, 0.2, 0]} material={m.bronze} />
            ))}
          </group>
        ))}
        {fruit.map((c, i) => (
          <mesh key={i} position={[-0.3 + i * 0.15, 0.85, (i % 2) * 0.1 - 0.05]} castShadow>
            <sphereGeometry args={[0.065, 12, 10]} />
            <meshStandardMaterial color={c} roughness={0.45} />
          </mesh>
        ))}
        <mesh position={[0.5, 0.85, 0.1]} material={m.bronze}>
          <cylinderGeometry args={[0.06, 0.04, 0.16, 14]} />
        </mesh>
      </group>

      {/* Balustrade along the harbour edge */}
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[-10.5 + i, T + 0.45, 7.8]} material={m.marble} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 0.8, 10]} />
        </mesh>
      ))}
      <Block size={[17.4, 0.12, 0.3]} position={[-2, T + 0.9, 7.8]} material={m.marble} />

      {/* Curved stair down to the landing */}
      {stairs.map((s, i) => (
        <mesh key={i} position={s.p} rotation-y={s.ry} material={m.marble} castShadow receiveShadow>
          <boxGeometry args={[0.45, 0.2, 2.2]} />
        </mesh>
      ))}
      <Block size={[7, 0.4, 3.5]} position={[0, 0.15, 13.5]} material={m.marble} />

      {/* A moored boat with a striped sail */}
      <group position={[-4.5, 0.15, 15]} rotation-y={0.3}>
        <mesh scale={[1, 0.5, 2.6]} material={m.hull} castShadow>
          <sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, 2, 0]} material={m.trunk}>
          <cylinderGeometry args={[0.05, 0.06, 4, 8]} />
        </mesh>
        <Drift amount={0.04} speed={0.9}>
          <mesh position={[0, 2.4, 0.05]} material={m.linen}>
            <planeGeometry args={[1.8, 2.2]} />
          </mesh>
        </Drift>
      </group>

      {/* Cypresses and olive trees on the terrace edge */}
      {[
        [-10, -10],
        [10, -10],
        [-10.2, 4],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, T + 3, z]} material={m.cypress} castShadow>
          <coneGeometry args={[0.8, 6, 12]} />
        </mesh>
      ))}
      {[
        [7, 4],
        [-8, -3],
      ].map(([x, z]) => (
        <group key={`o${x}${z}`} position={[x, T, z]}>
          <mesh position={[0, 0.3, 0]} material={m.marble}>
            <cylinderGeometry args={[0.7, 0.6, 0.6, 20]} />
          </mesh>
          <mesh position={[0, 1.2, 0]} rotation-z={0.15} material={m.trunk} castShadow>
            <cylinderGeometry args={[0.1, 0.16, 1.6, 8]} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[Math.sin(i * 1.7) * 0.6, 2.1 + (i % 2) * 0.3, Math.cos(i * 1.7) * 0.6]} material={m.olive} castShadow>
              <sphereGeometry args={[0.75, 12, 10]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}
