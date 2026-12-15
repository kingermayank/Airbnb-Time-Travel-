import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { Drift, Fire, Reflections, SkyDome, Sun, Terrain, Water, rng } from '../kit';
import { Block } from '../rooms';
import { mottled, weave, painted, bricks } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Nile Villa, Ancient Egypt, c. 2560 BCE.
 * A whitewashed villa terrace on the river. Papyrus columns hold a reed shade
 * roof; a painted frieze of geese runs along the wall. A lily pool and a
 * sycamore fill the walled garden, the bread oven smokes by the grain bins,
 * and across the Nile the Great Pyramid is half built.
 */

const ground = (x: number, z: number) => {
  // Villa plot at 0, river bank falling to the south, far bank and desert cliffs beyond.
  if (z < 12) return 0;
  if (z < 22) return -((z - 12) / 10) * 2.4;
  if (z < 160) return -2.6;
  const rise = Math.min(1, (z - 160) / 30) * 0.8;
  const cliffs = z > 720 ? Math.min(40, (z - 720) * 0.25) * (0.7 + 0.3 * Math.sin(x * 0.02)) : 0;
  return -2.6 + rise + cliffs + Math.sin(x * 0.05) * Math.cos(z * 0.04) * 0.3;
};

function Palm({ position, height = 7, lean = 0.1, mat }: { position: Vec3; height?: number; lean?: number; mat: { trunk: THREE.Material; frond: THREE.Material } }) {
  return (
    <group position={position} rotation-z={lean}>
      <mesh position={[0, height / 2, 0]} material={mat.trunk} castShadow>
        <cylinderGeometry args={[0.16, 0.24, height, 8]} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.1, height - 0.2, Math.sin(a) * 1.1]} rotation={[0, -a, -0.5]} material={mat.frond} castShadow>
            <boxGeometry args={[2.4, 0.04, 0.5]} />
          </mesh>
        );
      })}
    </group>
  );
}

function Pyramid({ position }: { position: Vec3 }) {
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d7bf8f', roughness: 1, flatShading: true }), []);
  const casing = useMemo(() => new THREE.MeshStandardMaterial({ color: '#efe5cf', roughness: 0.6, flatShading: true }), []);
  const ramp = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b89b6a', roughness: 1 }), []);
  const steps = 12;
  return (
    <group position={position}>
      {Array.from({ length: steps }, (_, i) => {
        const size = 230 * (1 - i / 16);
        return (
          <mesh key={i} position={[0, i * 9 + 4.5, 0]} material={i < 4 ? casing : stone}>
            <boxGeometry args={[size, 9, size]} />
          </mesh>
        );
      })}
      {/* Construction ramp wrapping the core */}
      {/* Rises from the ground toward the pyramid face, not away from it. */}
      <mesh position={[-60, 30, -125]} rotation={[-0.25, 0, 0]} material={ramp}>
        <boxGeometry args={[30, 6, 240]} />
      </mesh>
      {/* Lower courses already cased smooth */}
      <mesh position={[0, 18, 0]} rotation-y={Math.PI / 4} material={casing}>
        <coneGeometry args={[164, 36 * 1.2, 4, 1, true]} />
      </mesh>
    </group>
  );
}

export default function NileScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const wall = mottled('#f1eadb', 0.06, 5, 3).clone();
    wall.repeat.set(3, 1);
    wall.needsUpdate = true;
    const floor = bricks('#cdb48c', '#b39a72', 10, 5, 4).clone();
    floor.repeat.set(3, 3);
    floor.needsUpdate = true;
    return {
      wall: new THREE.MeshStandardMaterial({ map: wall, roughness: 0.95 }),
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.95 }),
      column: new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: 0.85 }),
      capital: new THREE.MeshStandardMaterial({ color: '#4f8a6a', roughness: 0.8 }),
      reeds: new THREE.MeshStandardMaterial({ map: weave('#b8995a', 0.25, 30), roughness: 1, side: THREE.DoubleSide }),
      linen: new THREE.MeshStandardMaterial({ map: weave('#f2ead6', 0.06), roughness: 0.95, side: THREE.DoubleSide }),
      mat: new THREE.MeshStandardMaterial({ map: weave('#c9a86a', 0.2, 24), roughness: 1 }),
      wood: new THREE.MeshStandardMaterial({ color: '#7a5434', roughness: 0.8 }),
      clay: new THREE.MeshStandardMaterial({ color: '#a8673e', roughness: 1 }),
      mud: new THREE.MeshStandardMaterial({ color: '#b98d5a', roughness: 1 }),
      trunk: new THREE.MeshStandardMaterial({ color: '#7a6448', roughness: 1 }),
      frond: new THREE.MeshStandardMaterial({ color: '#4d7a35', roughness: 0.9, side: THREE.DoubleSide }),
      leaf: new THREE.MeshStandardMaterial({ color: '#567f3a', roughness: 0.9 }),
      lily: new THREE.MeshStandardMaterial({ color: '#3f7a4a', roughness: 0.6, side: THREE.DoubleSide }),
      lotus: new THREE.MeshStandardMaterial({ color: '#7a95e0', roughness: 0.6 }),
      sand: mottled('#d9c08e', 0.15, 7, 2),
      bread: new THREE.MeshStandardMaterial({ color: '#c88d4f', roughness: 0.8 }),
    };
  }, []);

  const frieze = useMemo(
    () =>
      painted('nile-frieze', 1024, 128, (ctx, w, h) => {
        ctx.fillStyle = '#2f5f9a';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#d9b44a';
        ctx.fillRect(0, 0, w, 10);
        ctx.fillRect(0, h - 10, w, 10);
        for (let i = 0; i < 8; i++) {
          const x = 60 + i * 125;
          ctx.fillStyle = '#efe4c8';
          ctx.beginPath();
          ctx.ellipse(x, 70, 34, 18, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(x + 34, 48, 9, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(x + 24, 48, 8, 22);
          ctx.fillStyle = '#c0522a';
          ctx.beginPath();
          ctx.moveTo(x + 42, 46);
          ctx.lineTo(x + 54, 50);
          ctx.lineTo(x + 42, 52);
          ctx.fill();
          ctx.fillStyle = '#6a4a2a';
          ctx.fillRect(x - 30, 64, 30, 6);
        }
      }),
    [],
  );

  const lilies = useMemo(() => {
    const r = rng(6);
    return Array.from({ length: 16 }, () => [(r() - 0.5) * 3.2, (r() - 0.5) * 2.2, r() * Math.PI, r() < 0.4] as [number, number, number, boolean]);
  }, []);

  const papyrus = useMemo(() => {
    const r = rng(21);
    return Array.from({ length: lite ? 40 : 90 }, () => [(r() - 0.5) * 120, 15 + r() * 6, 1.2 + r() * 1.4] as [number, number, number]);
  }, [lite]);

  return (
    <>
      <SkyDome top="#4a86c8" horizon="#f1dcb4" bottom="#d6bf8f" sunDir={[-0.5, 0.42, 0.55]} sunColor="#ffe8bf" glow={1.0} />
      <fog attach="fog" args={['#eddcbd', 120, 1100]} />
      <hemisphereLight args={['#d6e6f4', '#b8955e', 0.8]} />
      <Sun position={[-20, 20, 24]} intensity={3.6} color="#ffe6bd" shadows={!lite} extent={16} />
      <Reflections color="#fff2dc" intensity={0.45} />

      <Terrain height={ground} map={m.sand} color="#e2c896" size={1400} segments={lite ? 120 : 220} repeat={160} position={[0, 0, 200]} />
      <Water size={[2000, 150]} position={[0, -1.7, 88]} color="#3f7f86" roughness={0.12} repeat={80} speed={0.015} bump={0.05} />
      <Pyramid position={[-140, -2, 560]} />

      {/* Terrace floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 1]} material={m.floor} receiveShadow>
        <planeGeometry args={[18, 16]} />
      </mesh>

      {/* Villa wall behind the terrace with painted frieze and doorways */}
      <Block size={[18, 4.2, 0.6]} position={[0, 2.1, -7]} material={m.wall} />
      <mesh position={[0, 3.2, -6.69]}>
        <planeGeometry args={[18, 0.6]} />
        <meshStandardMaterial map={frieze} roughness={0.9} />
      </mesh>
      {[-5, 4].map((x) => (
        <mesh key={x} position={[x, 1.2, -6.69]}>
          <planeGeometry args={[1.2, 2.4]} />
          <meshStandardMaterial color="#3a2c20" roughness={1} />
        </mesh>
      ))}
      <Block size={[0.6, 2.2, 8]} position={[-9, 1.1, 5]} material={m.wall} />
      <Block size={[0.6, 2.2, 8]} position={[9, 1.1, 5]} material={m.wall} />

      {/* Papyrus columns and reed shade roof */}
      {[-6, -2, 2, 6].map((x) => (
        <group key={x} position={[x, 0, -2]}>
          <mesh position={[0, 1.6, 0]} material={m.column} castShadow>
            <cylinderGeometry args={[0.22, 0.28, 3.2, 12]} />
          </mesh>
          <mesh position={[0, 3.35, 0]} material={m.capital} castShadow>
            <cylinderGeometry args={[0.45, 0.22, 0.5, 12]} />
          </mesh>
          <mesh position={[0, 0.08, 0]} material={m.column}>
            <cylinderGeometry args={[0.4, 0.42, 0.16, 16]} />
          </mesh>
        </group>
      ))}
      <Block size={[14, 0.18, 0.3]} position={[0, 3.65, -2]} material={m.wood} />
      <mesh position={[0, 3.85, -4.5]} rotation-x={-Math.PI / 2 + 0.06} material={m.reeds} castShadow receiveShadow>
        <planeGeometry args={[14, 5.4]} />
      </mesh>

      {/* Bed chamber glimpse: woven bed with a headrest under the frieze */}
      <group position={[-5, 0, -5.4]}>
        <Block size={[2, 0.45, 1.1]} position={[0, 0.3, 0]} material={m.wood} />
        <RoundedBox args={[1.9, 0.12, 1.0]} radius={0.04} position={[0, 0.58, 0]} material={m.linen} castShadow />
        <mesh position={[-0.75, 0.78, 0]} rotation-x={Math.PI / 2} material={m.wood}>
          <torusGeometry args={[0.16, 0.05, 8, 16, Math.PI]} />
        </mesh>
      </group>
      {/* Reed mats, low stools and a jar */}
      <mesh rotation-x={-Math.PI / 2} position={[1.5, 0.03, -3.5]} material={m.mat} receiveShadow>
        <planeGeometry args={[3.5, 2.2]} />
      </mesh>
      {[0.6, 2.4].map((x) => (
        <Block key={x} size={[0.5, 0.35, 0.4]} position={[x, 0.18, -3.4]} material={m.wood} />
      ))}
      <mesh position={[3.4, 0.45, -5.5]} scale={[1, 1.3, 1]} material={m.clay} castShadow>
        <sphereGeometry args={[0.35, 16, 12]} />
      </mesh>
      <Drift amount={0.03} speed={0.5}>
        <mesh position={[8.6, 2.3, -2]} rotation-y={-Math.PI / 2} material={m.linen}>
          <planeGeometry args={[2, 2.6]} />
        </mesh>
      </Drift>

      {/* Garden: lily pool and sycamore */}
      <group position={[-3.5, 0, 4]}>
        <Block size={[4.2, 0.3, 0.25]} position={[0, 0.15, 1.5]} material={m.wall} />
        <Block size={[4.2, 0.3, 0.25]} position={[0, 0.15, -1.5]} material={m.wall} />
        <Block size={[0.25, 0.3, 3.2]} position={[2.1, 0.15, 0]} material={m.wall} />
        <Block size={[0.25, 0.3, 3.2]} position={[-2.1, 0.15, 0]} material={m.wall} />
        <Water size={[4, 2.8]} position={[0, 0.18, 0]} color="#2f7d8a" roughness={0.04} repeat={3} speed={0.04} bump={0.02} />
        {lilies.map(([x, z, r, flower], i) => (
          <group key={i} position={[x, 0.2, z]} rotation-y={r}>
            <mesh rotation-x={-Math.PI / 2} material={m.lily}>
              <circleGeometry args={[0.18, 12, 0.3, Math.PI * 1.8]} />
            </mesh>
            {flower && (
              <mesh position={[0, 0.06, 0]} material={m.lotus}>
                <coneGeometry args={[0.07, 0.12, 6]} />
              </mesh>
            )}
          </group>
        ))}
      </group>
      <group position={[5, 0, 4]}>
        <mesh position={[0, 1.6, 0]} material={m.trunk} castShadow>
          <cylinderGeometry args={[0.28, 0.45, 3.2, 10]} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.sin(i * 1.3) * 1.6, 3.8 + (i % 2) * 0.5, Math.cos(i * 1.3) * 1.6]} material={m.leaf} castShadow>
            <sphereGeometry args={[1.5, 12, 10]} />
          </mesh>
        ))}
      </group>

      {/* Bread oven and grain bins */}
      <group position={[6.5, 0, -5]}>
        <mesh position={[0, 0.6, 0]} material={m.mud} castShadow>
          <sphereGeometry args={[0.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, 0, 0]} material={m.mud}>
          <cylinderGeometry args={[0.8, 0.85, 0.6, 20]} />
        </mesh>
        <Fire position={[0, 0.05, 0.75]} scale={0.5} light={4} />
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-0.3 + i * 0.25, 0.2, 1.3]} material={m.bread} castShadow>
            <coneGeometry args={[0.1, 0.35, 10]} />
          </mesh>
        ))}
        {[-1.8, -3].map((x) => (
          <group key={x} position={[x, 0, 0.2]}>
            <mesh position={[0, 0.9, 0]} material={m.mud} castShadow>
              <cylinderGeometry args={[0.55, 0.6, 1.8, 16]} />
            </mesh>
            <mesh position={[0, 2.1, 0]} material={m.mud} castShadow>
              <coneGeometry args={[0.6, 0.6, 16]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Landing, palms, papyrus and a boat with a square sail */}
      <Block size={[4, 0.3, 4]} position={[2, -1.6, 21]} material={m.wood} />
      <Palm position={[-8, 0, 9]} height={8} lean={0.08} mat={m} />
      <Palm position={[10, 0, 10]} height={9} lean={-0.12} mat={m} />
      <Palm position={[13, 0, 2]} height={7} lean={0.05} mat={m} />
      {papyrus.map(([x, z, h], i) => (
        <group key={i} position={[x, ground(x, z), z]}>
          <mesh position={[0, h / 2, 0]} material={m.frond}>
            <cylinderGeometry args={[0.02, 0.03, h, 4]} />
          </mesh>
          <mesh position={[0, h, 0]} material={m.frond}>
            <coneGeometry args={[0.18, 0.25, 6]} />
          </mesh>
        </group>
      ))}
      <Drift amount={0.08} speed={0.5}>
        <group position={[-12, -1.6, 55]} rotation-y={0.3}>
          <mesh scale={[1, 0.4, 4]} material={m.wood} castShadow>
            <sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 3, 0]} material={m.wood}>
            <cylinderGeometry args={[0.06, 0.08, 6, 8]} />
          </mesh>
          <mesh position={[0, 3.6, 0.1]} material={m.linen} castShadow>
            <planeGeometry args={[3.2, 3.6]} />
          </mesh>
        </group>
      </Drift>
    </>
  );
}
