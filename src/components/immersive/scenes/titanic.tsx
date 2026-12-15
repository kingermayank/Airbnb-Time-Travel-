import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { Lamp, Reflections, SkyDome, Sun, Water } from '../kit';
import { Block, Picture, Room, WindowFrame } from '../rooms';
import { panels, planks, rug, weave, painted } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * First-Class Suite, RMS Titanic, April 1912 (the timeline where it doesn't sink).
 * A white-panelled B-deck cabin with a brass bed and an electric fireplace.
 * Three windows open onto the enclosed promenade; past the rail, the Atlantic.
 */

const W = 6.4;
const D = 5;
const H = 2.8;

function BrassBed({ position, m }: { position: Vec3; m: Record<string, THREE.Material> }) {
  const rails = [-0.7, -0.35, 0, 0.35, 0.7];
  return (
    <group position={position}>
      <RoundedBox args={[1.55, 0.35, 2.0]} radius={0.05} position={[0, 0.45, 0]} material={m.linen} castShadow receiveShadow />
      <RoundedBox args={[1.6, 0.12, 1.5]} radius={0.05} position={[0, 0.66, 0.25]} material={m.quilt} castShadow />
      {[-0.4, 0.4].map((x) => (
        <RoundedBox key={x} args={[0.6, 0.16, 0.36]} radius={0.07} position={[x, 0.72, -0.72]} material={m.linen} castShadow />
      ))}
      {/* Head and foot frames */}
      {[
        [-1.02, 1.5],
        [1.02, 1.0],
      ].map(([z, h]) => (
        <group key={z} position={[0, 0, z]}>
          {[-0.8, 0.8].map((x) => (
            <mesh key={x} position={[x, h / 2, 0]} material={m.brass} castShadow>
              <cylinderGeometry args={[0.035, 0.035, h, 10]} />
            </mesh>
          ))}
          {[-0.8, 0.8].map((x) => (
            <mesh key={`k${x}`} position={[x, h + 0.04, 0]} material={m.brass}>
              <sphereGeometry args={[0.055, 12, 8]} />
            </mesh>
          ))}
          <mesh position={[0, h - 0.08, 0]} rotation-z={Math.PI / 2} material={m.brass} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 1.6, 8]} />
          </mesh>
          <mesh position={[0, 0.6, 0]} rotation-z={Math.PI / 2} material={m.brass}>
            <cylinderGeometry args={[0.02, 0.02, 1.6, 8]} />
          </mesh>
          {rails.map((x) => (
            <mesh key={`r${x}`} position={[x, (h - 0.08 + 0.6) / 2, 0]} material={m.brass}>
              <cylinderGeometry args={[0.012, 0.012, h - 0.68, 6]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Chair({ position, rotationY = 0, m }: { position: Vec3; rotationY?: number; m: Record<string, THREE.Material> }) {
  return (
    <group position={position} rotation-y={rotationY}>
      <RoundedBox args={[0.7, 0.18, 0.65]} radius={0.06} position={[0, 0.42, 0]} material={m.velvet} castShadow />
      <RoundedBox args={[0.7, 0.6, 0.14]} radius={0.06} position={[0, 0.78, -0.28]} material={m.velvet} castShadow />
      {[-0.32, 0.32].map((x) => (
        <RoundedBox key={x} args={[0.1, 0.24, 0.6]} radius={0.04} position={[x, 0.6, 0]} material={m.mahogany} castShadow />
      ))}
      {[
        [-0.3, -0.27],
        [0.3, -0.27],
        [-0.3, 0.27],
        [0.3, 0.27],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.17, z]} material={m.mahogany}>
          <cylinderGeometry args={[0.025, 0.02, 0.34, 8]} />
        </mesh>
      ))}
    </group>
  );
}

export default function TitanicScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const wall = panels('#efe8d8', '#c9b98f', 4, 3).clone();
    wall.repeat.set(0.6, 0.45);
    wall.needsUpdate = true;
    const deck = planks('#c39b6a', 12, 3).clone();
    deck.repeat.set(0.25, 0.4);
    deck.rotation = Math.PI / 2;
    deck.needsUpdate = true;
    const floorTex = planks('#7a4a2a', 10, 5).clone();
    floorTex.repeat.set(0.4, 0.4);
    floorTex.needsUpdate = true;
    const glassTint = new THREE.MeshPhysicalMaterial({ color: '#dfe9ee', transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
    return {
      wall: new THREE.MeshStandardMaterial({ map: wall, roughness: 0.55 }),
      outside: new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.6 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#f6f2e8', roughness: 0.8 }),
      floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }),
      deck: new THREE.MeshStandardMaterial({ map: deck, roughness: 0.75 }),
      carpet: new THREE.MeshStandardMaterial({ map: rug('#7a2730', '#d8c7a0', '#2f4a3a'), roughness: 1 }),
      mahogany: new THREE.MeshStandardMaterial({ map: planks('#5c2a17', 14, 8), roughness: 0.35 }),
      brass: new THREE.MeshStandardMaterial({ color: '#d1a24d', metalness: 0.9, roughness: 0.25 }),
      linen: new THREE.MeshStandardMaterial({ map: weave('#f6f3ec', 0.05), roughness: 0.95 }),
      quilt: new THREE.MeshStandardMaterial({ map: weave('#a8434d', 0.14, 40), roughness: 0.9 }),
      velvet: new THREE.MeshStandardMaterial({ map: weave('#7b2a33', 0.1, 50), roughness: 0.85 }),
      marbleDark: new THREE.MeshStandardMaterial({ color: '#3d3a36', roughness: 0.25 }),
      white: new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.5 }),
      steel: new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.6, metalness: 0.3 }),
      glow: new THREE.MeshBasicMaterial({ color: '#ff8a3c', toneMapped: false }),
      shade: new THREE.MeshStandardMaterial({ color: '#f1d9a8', emissive: '#ffcc80', emissiveIntensity: 0.6, roughness: 0.8, side: THREE.DoubleSide }),
      glass: glassTint,
      mirror: new THREE.MeshStandardMaterial({ color: '#cdd6db', metalness: 0.35, roughness: 0.22 }),
    };
  }, []);

  const seascape = useMemo(
    () =>
      painted('titanic-seascape', 512, 360, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#a9c2cf');
        g.addColorStop(0.55, '#e6dcc4');
        g.addColorStop(0.56, '#4b6478');
        g.addColorStop(1, '#2a3c4c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1f1f1f';
        ctx.fillRect(140, 170, 220, 22);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = '#c98a3a';
          ctx.fillRect(180 + i * 40, 120, 18, 50);
        }
      }),
    [],
  );

  const windowsAt = [-1.9, 0, 1.9];

  return (
    <>
      <SkyDome top="#5e8fc4" horizon="#dbe7ef" bottom="#2c4a62" sunDir={[0.3, 0.45, 0.8]} sunColor="#fff6e6" glow={0.8} />
      <fog attach="fog" args={['#cfdde6', 120, 1400]} />
      <hemisphereLight args={['#dfeaf3', '#5b4a3a', 0.8]} />
      <Sun position={[12, 18, 30]} intensity={3} color="#fff4e2" shadows={!lite} extent={12} />
      <Reflections color="#fff8ec" intensity={0.5} />

      {/* The cabin */}
      <Room
        w={W}
        d={D}
        h={H}
        wall={m.wall}
        floor={m.floor}
        ceiling={m.ceiling}
        outside={m.outside}
        openings={[
          ...windowsAt.map((x) => ({ wall: 's' as const, at: x, y: 0.85, w: 1.0, h: 1.25 })),
          { wall: 'w', at: 1.2, y: 0, w: 0.95, h: 2.15 },
        ]}
      />
      {windowsAt.map((x) => (
        <WindowFrame key={x} position={[x, 0.85, D / 2 + 0.02]} w={1.0} h={1.25} cols={2} rows={3} frame={m.white} glass={m.glass} />
      ))}
      {/* Coffered ceiling beams and a moulded cornice */}
      {[-1.6, 0, 1.6].map((x) => (
        <Block key={x} size={[0.18, 0.14, D]} position={[x, H - 0.07, 0]} material={m.ceiling} />
      ))}
      {[-1.2, 1.2].map((z) => (
        <Block key={z} size={[W, 0.14, 0.18]} position={[0, H - 0.07, z]} material={m.ceiling} />
      ))}
      {[
        { s: [W, 0.12, 0.08] as Vec3, p: [0, H - 0.08, -D / 2 + 0.04] as Vec3 },
        { s: [W, 0.12, 0.08] as Vec3, p: [0, H - 0.08, D / 2 - 0.04] as Vec3 },
        { s: [0.08, 0.12, D] as Vec3, p: [-W / 2 + 0.04, H - 0.08, 0] as Vec3 },
        { s: [0.08, 0.12, D] as Vec3, p: [W / 2 - 0.04, H - 0.08, 0] as Vec3 },
        { s: [W, 0.14, 0.04] as Vec3, p: [0, 0.07, -D / 2 + 0.02] as Vec3 },
        { s: [0.04, 0.14, D] as Vec3, p: [W / 2 - 0.02, 0.07, 0] as Vec3 },
      ].map((b, i) => (
        <Block key={i} size={b.s} position={b.p} material={i < 4 ? m.brass : m.mahogany} />
      ))}

      {/* Carpet */}
      <mesh rotation-x={-Math.PI / 2} position={[0.2, 0.005, 0]} material={m.carpet} receiveShadow>
        <planeGeometry args={[4.8, 3.6]} />
      </mesh>

      {/* Bed against the north wall, nightstands and lamps */}
      <BrassBed position={[-1.4, 0, -1.45]} m={m} />
      {[-2.55, -0.25].map((x) => (
        <group key={x} position={[x, 0, -2.2]}>
          <Block size={[0.5, 0.6, 0.45]} position={[0, 0.3, 0]} material={m.mahogany} />
          <mesh position={[0, 0.82, 0]} material={m.brass}>
            <cylinderGeometry args={[0.03, 0.08, 0.4, 10]} />
          </mesh>
          <mesh position={[0, 1.07, 0]} material={m.shade}>
            <cylinderGeometry args={[0.1, 0.18, 0.18, 16, 1, true]} />
          </mesh>
          <Lamp position={[0, 1.02, 0]} intensity={2.2} distance={4} bulb={0} color="#ffd59a" />
        </group>
      ))}

      {/* Fireplace and mirror on the east wall */}
      <group position={[W / 2 - 0.2, 0, -0.2]}>
        <Block size={[0.35, 1.15, 1.5]} position={[0, 0.575, 0]} material={m.mahogany} />
        <Block size={[0.42, 0.06, 1.7]} position={[-0.04, 1.18, 0]} material={m.mahogany} />
        <Block size={[0.05, 0.6, 0.8]} position={[-0.18, 0.45, 0]} material={m.marbleDark} />
        <mesh position={[-0.21, 0.36, 0]} rotation-y={-Math.PI / 2} material={m.glow}>
          <planeGeometry args={[0.6, 0.18]} />
        </mesh>
        <Lamp position={[-0.45, 0.4, 0]} intensity={2.5} distance={3} bulb={0} color="#ff9a4a" />
        <mesh position={[0.1, 1.85, 0]} rotation-y={-Math.PI / 2} material={m.brass}>
          <boxGeometry args={[1.0, 1.1, 0.04]} />
        </mesh>
        <mesh position={[0.07, 1.85, 0]} rotation-y={-Math.PI / 2} material={m.mirror}>
          <planeGeometry args={[0.9, 1.0]} />
        </mesh>
        <mesh position={[-0.05, 1.3, -0.6]} material={m.brass}>
          <cylinderGeometry args={[0.05, 0.07, 0.18, 10]} />
        </mesh>
      </group>

      {/* Sitting area by the windows */}
      <group>
        <RoundedBox args={[1.8, 0.4, 0.75]} radius={0.08} position={[0.6, 0.38, 1.8]} material={m.velvet} castShadow receiveShadow />
        <RoundedBox args={[1.8, 0.55, 0.16]} radius={0.06} position={[0.6, 0.78, 2.12]} material={m.velvet} castShadow />
        {[-0.3, 1.5].map((x) => (
          <RoundedBox key={x} args={[0.14, 0.55, 0.75]} radius={0.05} position={[x, 0.55, 1.8]} material={m.mahogany} castShadow />
        ))}
        <mesh position={[0.6, 0.55, 0.85]} material={m.mahogany} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.04, 28]} />
        </mesh>
        <mesh position={[0.6, 0.27, 0.85]} material={m.mahogany}>
          <cylinderGeometry args={[0.05, 0.18, 0.54, 12]} />
        </mesh>
        {/* Tea service */}
        <mesh position={[0.5, 0.62, 0.85]} material={m.white} castShadow>
          <sphereGeometry args={[0.08, 14, 10]} />
        </mesh>
        {[0.78, 0.7].map((x, i) => (
          <mesh key={x} position={[x, 0.59, 0.72 + i * 0.25]} material={m.white}>
            <cylinderGeometry args={[0.04, 0.03, 0.06, 12]} />
          </mesh>
        ))}
        <Chair position={[2.1, 0, 0.6]} rotationY={-2.2} m={m} />
      </group>

      {/* Wardrobe and a painting of the ship */}
      <Block size={[1.1, 2.1, 0.55]} position={[-W / 2 + 0.3, 1.05, -0.5]} material={m.mahogany} rotation={[0, Math.PI / 2, 0]} />
      <Picture position={[1.2, 1.65, -D / 2 + 0.01]} w={0.9} h={0.62} map={seascape} frame={m.brass} />

      {/* Ceiling light fixtures */}
      {[
        [-1.4, -0.8],
        [1.2, 0.8],
      ].map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, H - 0.25, z]}>
          <mesh material={m.brass}>
            <cylinderGeometry args={[0.02, 0.02, 0.4, 6]} />
          </mesh>
          <mesh position={[0, -0.2, 0]} material={m.shade}>
            <sphereGeometry args={[0.14, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          </mesh>
          <Lamp position={[0, -0.26, 0]} intensity={4} distance={6} color="#ffe0b0" bulb={0.04} />
        </group>
      ))}

      {/* Enclosed promenade outside the windows */}
      <group position={[0, 0, D / 2 + 0.25]}>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2.2]} material={m.deck} receiveShadow>
          <planeGeometry args={[60, 4.4]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position={[0, H + 0.3, 2.2]} material={m.white}>
          <planeGeometry args={[60, 4.4]} />
        </mesh>
        {[-12, -6, 6, 12].map((x) => (
          <mesh key={x} position={[x, 0, 0]} material={m.outside} castShadow>
            <boxGeometry args={[6 - W > 0 ? 0.01 : 0.01, 0.01, 0.01]} />
          </mesh>
        ))}
        {/* Outer wall of the neighbouring cabins */}
        <mesh position={[-15.2, H / 2 + 0.15, 0]} material={m.outside}>
          <boxGeometry args={[24, H + 0.3, 0.2]} />
        </mesh>
        <mesh position={[15.2, H / 2 + 0.15, 0]} material={m.outside}>
          <boxGeometry args={[24, H + 0.3, 0.2]} />
        </mesh>
        <mesh position={[0, H + 0.15, 0]} material={m.outside}>
          <boxGeometry args={[W + 0.6, 0.3, 0.2]} />
        </mesh>
        {/* Railing, stanchions and white posts */}
        <mesh position={[0, 1.05, 4.35]} material={m.mahogany} castShadow>
          <boxGeometry args={[60, 0.08, 0.14]} />
        </mesh>
        <mesh position={[0, 0.55, 4.38]} material={m.white}>
          <boxGeometry args={[60, 1.0, 0.04]} />
        </mesh>
        {Array.from({ length: 13 }, (_, i) => (
          <mesh key={i} position={[-24 + i * 4, (H + 0.3) / 2, 4.3]} material={m.white} castShadow>
            <boxGeometry args={[0.16, H + 0.3, 0.16]} />
          </mesh>
        ))}
        {/* Deck chairs */}
        {[-4, -2.2, 3].map((x) => (
          <group key={x} position={[x, 0, 3.0]} rotation-y={Math.PI}>
            <mesh position={[0, 0.35, 0]} rotation-x={0.15} material={m.mahogany} castShadow>
              <boxGeometry args={[0.6, 0.05, 1.2]} />
            </mesh>
            <mesh position={[0, 0.7, 0.55]} rotation-x={-0.9} material={m.mahogany} castShadow>
              <boxGeometry args={[0.6, 0.05, 0.75]} />
            </mesh>
            <RoundedBox args={[0.55, 0.06, 1.0]} radius={0.03} position={[0, 0.4, -0.1]} rotation-x={0.15} material={m.quilt} />
          </group>
        ))}
        {/* Ship's side falling away to the water */}
        <mesh position={[0, -9, 4.45]} material={m.steel}>
          <boxGeometry args={[60, 18, 0.1]} />
        </mesh>
      </group>
      <Water size={[3000, 3000]} position={[0, -17, 0]} color="#244459" roughness={0.15} repeat={300} speed={0.03} bump={0.08} />
    </>
  );
}
