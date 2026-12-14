import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { Lamp, Reflections, SkyDome, Sun, rng } from '../kit';
import { Block, Picture, Room, WindowFrame } from '../rooms';
import { bricks, mottled, planks, rug, tiles, weave, painted } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Monica's Apartment, Greenwich Village, New York, 1995.
 * A lavender two-bedroom walk-up: the purple front door with its little
 * yellow frame, blue kitchen shelves, mismatched chairs around the table, a
 * cream sofa and a TV with a VCR. A brick balcony looks over the courtyard.
 */

const W = 9;
const D = 7;
const H = 2.9;

function Building({ position, size, seed }: { position: Vec3; size: Vec3; seed: number }) {
  const mat = useMemo(() => {
    const t = bricks(['#8a4a35', '#9a5a3c', '#7a4434'][seed % 3], '#b5a48c', 24, 8, seed).clone();
    t.repeat.set(size[0] / 4, size[1] / 4);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  }, [seed, size]);
  const windows = useMemo(() => {
    const r = rng(seed);
    const out: { p: Vec3; lit: boolean }[] = [];
    for (let y = 2; y < size[1] - 1; y += 3) {
      for (let x = -size[0] / 2 + 1.5; x < size[0] / 2 - 1; x += 2.4) out.push({ p: [x, y, -size[2] / 2 - 0.02], lit: r() < 0.3 });
    }
    return out;
  }, [seed, size]);
  return (
    <group position={position}>
      <mesh position={[0, size[1] / 2, 0]} material={mat}>
        <boxGeometry args={size} />
      </mesh>
      {windows.map((w, i) => (
        <mesh key={i} position={[w.p[0], w.p[1], w.p[2]]} rotation-y={Math.PI}>
          <planeGeometry args={[1.1, 1.7]} />
          <meshStandardMaterial color={w.lit ? '#f6d89a' : '#3a4450'} emissive={w.lit ? '#f2c06a' : '#000000'} emissiveIntensity={w.lit ? 0.6 : 0} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

export default function ManhattanScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const wall = mottled('#8f7fb3', 0.05, 4, 2).clone();
    wall.repeat.set(0.3, 0.3);
    wall.needsUpdate = true;
    const floor = planks('#9a6a3e', 9, 15).clone();
    floor.repeat.set(0.45, 0.45);
    floor.needsUpdate = true;
    const brick = bricks('#8f4b36', '#bcae98', 14, 5, 3).clone();
    brick.repeat.set(1.5, 0.5);
    brick.needsUpdate = true;
    return {
      wall: new THREE.MeshStandardMaterial({ map: wall, roughness: 0.85 }),
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.4 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#f1ece2', roughness: 0.9 }),
      outside: new THREE.MeshStandardMaterial({ map: brick, roughness: 0.95 }),
      brick: new THREE.MeshStandardMaterial({ map: brick, roughness: 0.95 }),
      trim: new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.5 }),
      door: new THREE.MeshStandardMaterial({ color: '#6b3f8f', roughness: 0.45 }),
      yellow: new THREE.MeshStandardMaterial({ color: '#e8c23a', roughness: 0.5 }),
      shelf: new THREE.MeshStandardMaterial({ color: '#3f8fa8', roughness: 0.5 }),
      counter: new THREE.MeshStandardMaterial({ map: tiles('#f3ede0', '#efe8d8', '#cfc4ae', 6), roughness: 0.3 }),
      cabinet: new THREE.MeshStandardMaterial({ color: '#eae3d4', roughness: 0.6 }),
      fridge: new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.35 }),
      steel: new THREE.MeshStandardMaterial({ color: '#b9bab8', metalness: 0.8, roughness: 0.3 }),
      sofa: new THREE.MeshStandardMaterial({ map: weave('#e8dcc4', 0.08), roughness: 0.95 }),
      chairA: new THREE.MeshStandardMaterial({ color: '#2f6a5a', roughness: 0.6 }),
      chairB: new THREE.MeshStandardMaterial({ color: '#c8a64a', roughness: 0.6 }),
      chairC: new THREE.MeshStandardMaterial({ color: '#6b4a2a', roughness: 0.6 }),
      chairD: new THREE.MeshStandardMaterial({ color: '#d0d4d6', roughness: 0.4, metalness: 0.4 }),
      wood: new THREE.MeshStandardMaterial({ map: planks('#7a5232', 5, 2), roughness: 0.55 }),
      rug: new THREE.MeshStandardMaterial({ map: rug('#5a6a8a', '#c8a46a', '#8a3a3a'), roughness: 1 }),
      tv: new THREE.MeshStandardMaterial({ color: '#202022', roughness: 0.35 }),
      screen: new THREE.MeshStandardMaterial({ color: '#1b2a30', roughness: 0.15, metalness: 0.2 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#dfe8ec', transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }),
      plant: new THREE.MeshStandardMaterial({ color: '#4a7a3e', roughness: 0.8 }),
      iron: new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.5, metalness: 0.6 }),
    };
  }, []);

  const mugs = ['#c0392b', '#f1c40f', '#2e86c1', '#e8e2d4', '#7d3c98', '#27ae60'];
  const poster = useMemo(
    () =>
      painted('manhattan-poster', 384, 512, (ctx, w, h) => {
        ctx.fillStyle = '#efe4cf';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#c0392b';
        ctx.fillRect(30, 30, w - 60, h * 0.55);
        ctx.fillStyle = '#efe4cf';
        ctx.font = 'bold 54px Georgia, serif';
        ctx.fillText('CAFÉ', 60, 150);
        ctx.font = 'italic 34px Georgia, serif';
        ctx.fillText('Paris, 1928', 60, 210);
        ctx.fillStyle = '#2a2a2a';
        ctx.font = '22px Georgia, serif';
        ctx.fillText('Exposition', 60, h - 80);
      }),
    [],
  );

  return (
    <>
      <SkyDome top="#7fa7d6" horizon="#eef0ee" bottom="#8a8a86" sunDir={[-0.3, 0.6, 0.6]} sunColor="#fff6e6" glow={0.7} />
      <fog attach="fog" args={['#e6e6e2', 60, 400]} />
      <hemisphereLight args={['#e6eef8', '#7a6a5a', 0.75]} />
      <Sun position={[-10, 22, 20]} intensity={2.8} color="#fff4e2" shadows={!lite} extent={12} />
      <Reflections color="#fff6ea" intensity={0.45} />

      {/* Courtyard buildings and a water tower */}
      <Building position={[-6, -10, 22]} size={[16, 26, 10]} seed={1} />
      <Building position={[12, -10, 24]} size={[14, 30, 10]} seed={2} />
      <Building position={[-24, -10, 6]} size={[10, 24, 22]} seed={3} />
      <Building position={[30, -10, 10]} size={[12, 34, 12]} seed={4} />
      <group position={[12, 20.5, 24]}>
        {[-1, 1].map((x) =>
          [-1, 1].map((z) => (
            <mesh key={`${x}${z}`} position={[x * 1.2, 1.2, z * 1.2]} material={m.iron}>
              <cylinderGeometry args={[0.06, 0.06, 2.4, 6]} />
            </mesh>
          )),
        )}
        <mesh position={[0, 3.8, 0]} material={m.wood}>
          <cylinderGeometry args={[1.8, 1.8, 3, 20]} />
        </mesh>
        <mesh position={[0, 5.8, 0]} material={m.iron}>
          <coneGeometry args={[1.9, 1.1, 20]} />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -10, 14]}>
        <planeGeometry args={[80, 30]} />
        <meshStandardMaterial color="#6b6b66" roughness={1} />
      </mesh>
      <mesh position={[0, -5, 4.2]} material={m.outside}>
        <boxGeometry args={[30, 10, 0.4]} />
      </mesh>

      <Room
        w={W}
        d={D}
        h={H}
        wall={m.wall}
        floor={m.floor}
        ceiling={m.ceiling}
        outside={m.outside}
        openings={[
          { wall: 's', at: -2.6, y: 0.7, w: 1.2, h: 1.7 },
          { wall: 's', at: 1.0, y: 0, w: 1.0, h: 2.2 },
          { wall: 'n', at: -1.5, y: 0, w: 0.95, h: 2.1 },
        ]}
      />
      <WindowFrame position={[-2.6, 0.7, D / 2 + 0.03]} w={1.2} h={1.7} cols={2} rows={4} frame={m.trim} glass={m.glass} />
      <WindowFrame position={[1.0, 0, D / 2 + 0.03]} w={1.0} h={2.2} cols={1} rows={3} frame={m.trim} glass={m.glass} />
      {/* Purple front door with the yellow frame */}
      <group position={[-1.5, 0, -D / 2 - 0.02]}>
        <Block size={[0.95, 2.1, 0.06]} position={[0, 1.05, 0]} material={m.door} />
        <mesh position={[0, 1.55, 0.04]} material={m.yellow}>
          <torusGeometry args={[0.07, 0.025, 8, 4]} />
        </mesh>
        <Block size={[1.1, 0.08, 0.1]} position={[0, 2.14, 0.05]} material={m.trim} />
        <mesh position={[0.35, 1.0, 0.06]} material={m.steel}>
          <sphereGeometry args={[0.035, 10, 8]} />
        </mesh>
      </group>
      {/* Baseboards */}
      <Block size={[W, 0.12, 0.03]} position={[0, 0.06, -D / 2 + 0.015]} material={m.trim} />
      <Block size={[0.03, 0.12, D]} position={[-W / 2 + 0.015, 0.06, 0]} material={m.trim} />

      {/* Kitchen along the east wall */}
      <group position={[W / 2 - 0.35, 0, -1.2]}>
        <Block size={[0.62, 0.88, 3.2]} position={[0, 0.44, 0]} material={m.cabinet} />
        <Block size={[0.66, 0.04, 3.24]} position={[-0.02, 0.9, 0]} material={m.counter} />
        <Block size={[0.6, 0.9, 0.75]} position={[0, 0.45, 1.95]} material={m.fridge} />
        <Block size={[0.7, 1.75, 0.75]} position={[0, 0.875, -2.0]} material={m.fridge} />
        <Block size={[0.03, 0.4, 0.04]} position={[-0.36, 1.1, -1.7]} material={m.steel} />
        <mesh position={[-0.05, 0.93, 1.9]} material={m.iron}>
          <boxGeometry args={[0.5, 0.02, 0.6]} />
        </mesh>
        {[1.75, 2.05].map((z) => (
          <mesh key={z} position={[-0.05, 0.95, z]} rotation-x={Math.PI / 2} material={m.iron}>
            <torusGeometry args={[0.09, 0.012, 6, 16]} />
          </mesh>
        ))}
        <mesh position={[-0.02, 0.91, 0.3]} material={m.steel}>
          <boxGeometry args={[0.45, 0.04, 0.6]} />
        </mesh>
        {/* Blue open shelves with mugs */}
        {[1.5, 1.95].map((y) => (
          <group key={y}>
            <Block size={[0.3, 0.04, 2.4]} position={[0.12, y, 0.3]} material={m.shelf} />
            {mugs.map((c, i) => (
              <mesh key={i} position={[0.08, y + 0.07, -0.7 + i * 0.35]}>
                <cylinderGeometry args={[0.045, 0.04, 0.1, 12]} />
                <meshStandardMaterial color={c} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
        <Block size={[0.04, 0.6, 2.4]} position={[0.26, 1.73, 0.3]} material={m.shelf} />
      </group>

      {/* Dining table with mismatched chairs */}
      <group position={[1.9, 0, -1.4]}>
        <mesh position={[0, 0.74, 0]} material={m.wood} castShadow receiveShadow>
          <boxGeometry args={[1.5, 0.05, 1.0]} />
        </mesh>
        {[
          [-0.68, -0.42],
          [0.68, -0.42],
          [-0.68, 0.42],
          [0.68, 0.42],
        ].map(([x, z]) => (
          <Block key={`${x}${z}`} size={[0.05, 0.72, 0.05]} position={[x, 0.36, z]} material={m.wood} />
        ))}
        {[
          [-1.05, 0, Math.PI / 2, m.chairA],
          [1.05, 0, -Math.PI / 2, m.chairB],
          [0, -0.75, 0, m.chairC],
          [0, 0.75, Math.PI, m.chairD],
        ].map(([x, z, r, mat], i) => (
          <group key={i} position={[x as number, 0, z as number]} rotation-y={r as number}>
            <Block size={[0.44, 0.05, 0.42]} position={[0, 0.46, 0]} material={mat as THREE.Material} />
            <Block size={[0.44, 0.5, 0.04]} position={[0, 0.72, -0.2]} material={mat as THREE.Material} />
            {[
              [-0.19, -0.18],
              [0.19, -0.18],
              [-0.19, 0.18],
              [0.19, 0.18],
            ].map(([a, b]) => (
              <Block key={`${a}${b}`} size={[0.035, 0.46, 0.035]} position={[a, 0.23, b]} material={mat as THREE.Material} />
            ))}
          </group>
        ))}
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.07, 0.05, 0.16, 12]} />
          <meshStandardMaterial color="#e8e2d4" roughness={0.3} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.sin(i) * 0.05, 0.98 + i * 0.02, Math.cos(i) * 0.05]}>
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshStandardMaterial color={['#e8c23a', '#c0392b', '#f4efe4', '#e07a9a', '#e8c23a'][i]} />
          </mesh>
        ))}
        <mesh position={[0, 2.25, 0]} material={m.iron}>
          <cylinderGeometry args={[0.005, 0.005, 1.1, 4]} />
        </mesh>
        <mesh position={[0, 1.7, 0]}>
          <sphereGeometry args={[0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#d9772e" side={THREE.DoubleSide} emissive="#ffb06a" emissiveIntensity={0.3} />
        </mesh>
        <Lamp position={[0, 1.6, 0]} intensity={3.5} distance={6} color="#ffd59a" bulb={0.04} />
      </group>

      {/* Living room: sofa, coffee table, armchair, TV and VCR */}
      <mesh rotation-x={-Math.PI / 2} position={[-2.4, 0.005, 0.7]} material={m.rug} receiveShadow>
        <planeGeometry args={[3.4, 2.6]} />
      </mesh>
      <group position={[-2.4, 0, -0.3]}>
        <RoundedBox args={[2.3, 0.45, 0.95]} radius={0.12} position={[0, 0.25, 0]} material={m.sofa} castShadow receiveShadow />
        <RoundedBox args={[2.3, 0.5, 0.26]} radius={0.12} position={[0, 0.68, -0.38]} material={m.sofa} castShadow />
        {[-1.1, 1.1].map((x) => (
          <RoundedBox key={x} args={[0.26, 0.62, 0.95]} radius={0.12} position={[x, 0.36, 0]} material={m.sofa} castShadow />
        ))}
        {[-0.6, 0.55].map((x, i) => (
          <RoundedBox key={x} args={[0.45, 0.4, 0.14]} radius={0.06} position={[x, 0.66, -0.2]} rotation-x={-0.3} material={i ? m.chairA : m.chairB} castShadow />
        ))}
      </group>
      <group position={[-2.4, 0, 0.95]}>
        <Block size={[1.3, 0.06, 0.7]} position={[0, 0.42, 0]} material={m.wood} />
        <Block size={[1.2, 0.04, 0.6]} position={[0, 0.12, 0]} material={m.wood} />
        {[
          [-0.6, -0.3],
          [0.6, -0.3],
          [-0.6, 0.3],
          [0.6, 0.3],
        ].map(([x, z]) => (
          <Block key={`${x}${z}`} size={[0.06, 0.42, 0.06]} position={[x, 0.21, z]} material={m.wood} />
        ))}
        <mesh position={[0.2, 0.47, 0.05]} material={m.trim}>
          <cylinderGeometry args={[0.045, 0.04, 0.09, 12]} />
        </mesh>
        <mesh position={[-0.25, 0.46, -0.05]} rotation-y={0.3}>
          <boxGeometry args={[0.28, 0.02, 0.36]} />
          <meshStandardMaterial color="#b3261e" roughness={0.7} />
        </mesh>
      </group>
      <group position={[-0.5, 0, 1.6]} rotation-y={-2.4}>
        <RoundedBox args={[0.85, 0.42, 0.8]} radius={0.12} position={[0, 0.25, 0]} material={m.sofa} castShadow />
        <RoundedBox args={[0.85, 0.5, 0.2]} radius={0.1} position={[0, 0.66, -0.3]} material={m.sofa} castShadow />
      </group>
      <group position={[-2.4, 0, 2.9]} rotation-y={Math.PI}>
        <Block size={[1.3, 0.55, 0.45]} position={[0, 0.275, 0]} material={m.wood} />
        <RoundedBox args={[0.7, 0.55, 0.5]} radius={0.04} position={[0, 0.85, 0]} material={m.tv} castShadow />
        <mesh position={[0, 0.86, 0.252]} material={m.screen}>
          <planeGeometry args={[0.52, 0.4]} />
        </mesh>
        <Block size={[0.42, 0.09, 0.3]} position={[0.3, 0.6, 0.05]} material={m.tv} />
        <mesh position={[0.4, 0.6, 0.205]}>
          <planeGeometry args={[0.08, 0.02]} />
          <meshBasicMaterial color="#5dff6a" toneMapped={false} />
        </mesh>
      </group>
      {/* Writing desk by the window with the landline */}
      <group position={[-3.9, 0, 2.6]}>
        <Block size={[1.0, 0.04, 0.55]} position={[0, 0.74, 0]} material={m.wood} />
        <Block size={[0.04, 0.72, 0.5]} position={[-0.46, 0.36, 0]} material={m.wood} />
        <Block size={[0.04, 0.72, 0.5]} position={[0.46, 0.36, 0]} material={m.wood} />
        <Block size={[0.22, 0.07, 0.18]} position={[0.2, 0.8, 0]} material={m.trim} />
        <mesh position={[0.2, 0.86, 0]} rotation-z={Math.PI / 2} material={m.trim}>
          <capsuleGeometry args={[0.025, 0.16, 4, 8]} />
        </mesh>
        <Block size={[0.16, 0.05, 0.12]} position={[-0.2, 0.79, 0]} material={m.tv} />
      </group>
      <Picture position={[-2.4, 1.8, -D / 2 + 0.01]} w={0.7} h={0.95} map={poster} frame={m.wood} />
      <group position={[-4.1, 0, -2.9]}>
        <mesh position={[0, 0.2, 0]} material={m.trim}>
          <cylinderGeometry args={[0.18, 0.14, 0.4, 16]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.sin(i * 1.4) * 0.16, 0.6 + i * 0.12, Math.cos(i * 1.4) * 0.16]} material={m.plant} castShadow>
            <sphereGeometry args={[0.2, 10, 8]} />
          </mesh>
        ))}
      </group>
      <Lamp position={[-3.9, 1.6, 2.4]} intensity={2.5} distance={4} color="#ffd59a" bulb={0.05} />

      {/* Brick balcony outside the door */}
      <group position={[1.0, 0, D / 2 + 1.0]}>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]}>
          <planeGeometry args={[3, 1.8]} />
          <meshStandardMaterial color="#8a7a6a" roughness={1} />
        </mesh>
        <Block size={[3, 0.25, 1.8]} position={[0, -0.13, 0]} material={m.brick} />
        <Block size={[3, 0.9, 0.25]} position={[0, 0.45, 0.9]} material={m.brick} />
        <Block size={[0.25, 0.9, 1.8]} position={[-1.5, 0.45, 0]} material={m.brick} />
        <Block size={[0.25, 0.9, 1.8]} position={[1.5, 0.45, 0]} material={m.brick} />
        <mesh position={[0.9, 0.35, 0.4]} material={m.plant}>
          <sphereGeometry args={[0.3, 10, 8]} />
        </mesh>
        <group position={[-0.7, 0, 0.2]}>
          <Block size={[0.42, 0.04, 0.42]} position={[0, 0.45, 0]} material={m.iron} />
          <Block size={[0.42, 0.4, 0.04]} position={[0, 0.66, -0.2]} material={m.iron} />
        </group>
      </group>
    </>
  );
}
