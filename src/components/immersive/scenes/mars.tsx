import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox, Sparkles } from '@react-three/drei';
import { Lamp, Reflections, Rocks, SkyDome, Sun, Terrain, glassMaterial, hills } from '../kit';
import { bumpNoise, label, mottled, panels, planks, weave } from '../textures';
import type { SceneProps } from '../types';

/*
 * Mars Colony Pod, Olympus Mons, 2050 CE.
 * A white habitat cylinder lying on the plain, with a panoramic window strip
 * facing Olympus Mons (+z). Kitchen at the west end, lounge in the middle,
 * workspace by the window, bedroom behind a round bulkhead at the east end.
 */

const R = 2.5; // inner hull radius
const C = 1.5; // hull axis height above the floor
const L = 12; // module length (x from -6 to 6)
const WIN_START = THREE.MathUtils.degToRad(-22);
const WIN_LEN = THREE.MathUtils.degToRad(60);

const ground = (() => {
  const h = hills(9, 0.012, 21);
  return (x: number, z: number) => {
    const r = Math.hypot(x + 5, z);
    const t = THREE.MathUtils.smoothstep(r, 22, 90);
    return h(x, z) * t - 0.02;
  };
})();

function hullGeometry(radius: number, thetaStart: number, thetaLength: number) {
  const g = new THREE.CylinderGeometry(radius, radius, L, 72, 1, true, thetaStart, thetaLength);
  g.rotateZ(Math.PI / 2);
  return g;
}

/** A flat end cap with an optional round or door-shaped opening, facing +x or -x. */
function capGeometry(radius: number, facing: 1 | -1, hole?: (path: THREE.Path) => void) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  if (hole) {
    const p = new THREE.Path();
    hole(p);
    shape.holes.push(p);
  }
  const g = new THREE.ShapeGeometry(shape, 48);
  g.rotateY(facing === 1 ? Math.PI / 2 : -Math.PI / 2);
  return g;
}

function roundedRectPath(p: THREE.Path, x: number, y: number, w: number, h: number, r: number) {
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
}

function OlympusMons() {
  const geometry = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const Rm = 620;
    const H = 46;
    for (let i = 0; i <= 40; i++) {
      const d = (i / 40) * Rm;
      const t = d / Rm;
      // Broad shield profile with a shallow caldera at the summit.
      let h = H * Math.pow(1 - t * t, 1.6);
      if (t < 0.08) h -= (1 - t / 0.08) * 4;
      pts.push(new THREE.Vector2(Math.max(d, 0.01), h));
    }
    pts.reverse();
    return new THREE.LatheGeometry(pts, 96);
  }, []);
  return (
    <mesh geometry={geometry} position={[120, -6, 720]}>
      <meshStandardMaterial color="#c98a5e" roughness={1} />
    </mesh>
  );
}

function Rover({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const wheels: [number, number][] = [
    [-0.7, -0.62],
    [0, -0.62],
    [0.7, -0.62],
    [-0.7, 0.62],
    [0, 0.62],
    [0.7, 0.62],
  ];
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[1.8, 0.34, 1.0]} radius={0.06} position={[0, 0.62, 0]} castShadow>
        <meshStandardMaterial color="#e9e4dc" roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[1.7, 0.04, 1.1]} />
        <meshStandardMaterial color="#1d2a44" metalness={0.4} roughness={0.25} />
      </mesh>
      <mesh position={[0.7, 1.15, 0.25]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.7, 8]} />
        <meshStandardMaterial color="#9c968c" />
      </mesh>
      <mesh position={[0.7, 1.52, 0.25]} castShadow>
        <boxGeometry args={[0.22, 0.14, 0.18]} />
        <meshStandardMaterial color="#d8d2c8" />
      </mesh>
      {wheels.map(([x, z]) => (
        <group key={`${x}-${z}`} position={[x, 0.26, z]}>
          <mesh rotation-x={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.2, 16]} />
            <meshStandardMaterial color="#3b3a38" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.06, 0.3, 0.06]} />
            <meshStandardMaterial color="#8d877d" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SolarArray({ x, length }: { x: number; length: number }) {
  const phi = 0.5;
  return (
    <group position={[x, C, 0]}>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0, Math.cos(phi) * (R + 0.18), side * Math.sin(phi) * (R + 0.18)]}
          rotation-x={side * phi}
          castShadow
        >
          <boxGeometry args={[length, 0.03, 1.3]} />
          <meshStandardMaterial color="#1a2742" metalness={0.5} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function Module({
  x,
  length,
  materials,
}: {
  x: number;
  length: number;
  materials: { hull: THREE.Material };
}) {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(R + 0.12, R + 0.12, length, 48, 1, false);
    g.rotateZ(Math.PI / 2);
    return g;
  }, [length]);
  return (
    <group position={[x, C, 0]}>
      <mesh geometry={geo} material={materials.hull} castShadow receiveShadow />
      {[-length / 2 + 0.6, length / 2 - 0.6].map((lx) =>
        [-1, 1].map((s) => (
          <mesh key={`${lx}-${s}`} position={[lx, -1.9, s * 1.6]} rotation-x={s * 0.35} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 1.4, 8]} />
            <meshStandardMaterial color="#b9b3a9" metalness={0.5} roughness={0.4} />
          </mesh>
        )),
      )}
    </group>
  );
}

export default function MarsScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const wallTex = panels('#ece7df', '#cbc3b7', 4, 2).clone();
    wallTex.repeat.set(3, 3);
    wallTex.needsUpdate = true;
    const hullTex = panels('#efebe4', '#bdb5aa', 8, 3).clone();
    hullTex.repeat.set(3, 2);
    hullTex.needsUpdate = true;
    const floorTex = planks('#a87a52', 6).clone();
    floorTex.repeat.set(4, 1.4);
    floorTex.needsUpdate = true;
    return {
      wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.55, side: THREE.BackSide }),
      hull: new THREE.MeshStandardMaterial({ map: hullTex, roughness: 0.6, metalness: 0.05 }),
      cap: new THREE.MeshStandardMaterial({ color: '#e6e0d6', roughness: 0.55, side: THREE.DoubleSide }),
      floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 }),
      glass: glassMaterial('#e8d6c4', 0.1),
      rib: new THREE.MeshStandardMaterial({ color: '#d9d2c6', roughness: 0.35, metalness: 0.2 }),
      walnut: new THREE.MeshStandardMaterial({ map: planks('#6b4428', 10, 9), roughness: 0.45 }),
      quartz: new THREE.MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.2 }),
      steel: new THREE.MeshStandardMaterial({ color: '#c9c7c2', metalness: 0.85, roughness: 0.25 }),
      dark: new THREE.MeshStandardMaterial({ color: '#1f1f22', roughness: 0.3, metalness: 0.3 }),
      fabric: new THREE.MeshStandardMaterial({ map: weave('#e7e0d3', 0.08), roughness: 0.95 }),
      linen: new THREE.MeshStandardMaterial({ map: weave('#f3f1ec', 0.05), roughness: 0.95 }),
      throwMat: new THREE.MeshStandardMaterial({ map: weave('#a9a39a', 0.12), roughness: 0.95 }),
      leather: new THREE.MeshStandardMaterial({ color: '#b77c4f', roughness: 0.55 }),
      led: new THREE.MeshBasicMaterial({ color: '#ffe2b8', toneMapped: false }),
      screen: new THREE.MeshBasicMaterial({
        map: label('mars-screen', ['OLYMPUS BASE', 'O₂ 21%  ·  21°C  ·  EARTH DELAY 12 MIN'], {
          bg: '#0e1a24',
          fg: '#9fd8ff',
          size: 34,
          width: 1024,
          height: 512,
        }),
        toneMapped: false,
      }),
      poster: new THREE.MeshStandardMaterial({
        map: label('mars-poster', ['MARS', 'NEXT STOP', '2050'], { bg: '#c2502b', fg: '#fff4e6', size: 92, width: 512, height: 720 }),
        roughness: 0.6,
      }),
      plant: new THREE.MeshStandardMaterial({ color: '#4f7d3a', roughness: 0.8 }),
      rug: new THREE.MeshStandardMaterial({ map: weave('#d9cbb6', 0.1, 40), roughness: 1 }),
      regolith: mottled('#b0623a', 0.22, 6, 4, 256),
    };
  }, []);

  const geo = useMemo(
    () => ({
      wall: hullGeometry(R, WIN_START + WIN_LEN, Math.PI * 2 - WIN_LEN),
      glass: hullGeometry(R + 0.05, WIN_START, WIN_LEN),
      outer: hullGeometry(R + 0.12, WIN_START + WIN_LEN, Math.PI * 2 - WIN_LEN),
      capWest: capGeometry(R + 0.12, 1, (p) => roundedRectPath(p, -0.55, -C + 0.02, 1.1, 2.05, 0.45)),
      capEast: capGeometry(R + 0.12, -1, (p) => p.absarc(0.2, 0.35, 0.62, 0, Math.PI * 2, true)),
      bulkhead: capGeometry(R, 1, (p) => roundedRectPath(p, -0.62, -C + 0.001, 1.24, 2.15, 0.5)),
    }),
    [],
  );

  const ribs = [-6, -4, -2, 0, 4, 6];

  return (
    <>
      <SkyDome top="#b98d68" horizon="#e7c29b" bottom="#9b5a36" sunDir={[0.45, 0.55, 0.7]} sunColor="#fff4e2" sunSize={1.4} glow={0.9} />
      <fog attach="fog" args={['#ddb38c', 60, 1100]} />
      <hemisphereLight args={['#f6d6b3', '#6e3820', 0.9]} />
      <Sun position={[18, 22, 28]} intensity={3.2} color="#ffe9cf" shadows={!lite} extent={16} target={[0, 0, 0]} />
      <Reflections color="#ffe6c8" intensity={0.6} />

      {/* Ground, rocks, distant volcano */}
      <Terrain height={ground} map={m.regolith} color="#d4865a" size={900} segments={lite ? 90 : 160} repeat={140} />
      <Rocks
        count={lite ? 80 : 180}
        radius={90}
        minRadius={4}
        center={[-5, 0, 0]}
        size={[0.08, 1.2]}
        color="#7b3c22"
        seed={11}
        ground={ground}
        avoid={(x, z) => Math.abs(z) < 4 && x > -21 && x < 8}
      />
      <OlympusMons />
      <Sparkles count={lite ? 30 : 70} scale={[60, 6, 30]} position={[0, 3, 26]} size={2.5} speed={0.15} color="#f3c79a" opacity={0.5} />

      {/* Exterior shell, end caps, a second module and a rover */}
      <group position={[0, C, 0]}>
        <mesh geometry={geo.outer} material={m.hull} castShadow />
        <mesh geometry={geo.capWest} material={m.cap} position={[-L / 2, 0, 0]} castShadow />
        <mesh geometry={geo.capEast} material={m.cap} position={[L / 2, 0, 0]} castShadow />
        {/* Hatch frame and porthole ring */}
        <mesh position={[L / 2 + 0.02, 0.35, 0.2]} rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.64, 0.06, 10, 40]} />
          <meshStandardMaterial color="#c8c1b5" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[L / 2 + 0.03, 0.35, 0.2]} rotation-y={Math.PI / 2} material={m.glass}>
          <circleGeometry args={[0.62, 32]} />
        </mesh>
      </group>
      <SolarArray x={0} length={L - 0.6} />
      {[-L / 2 + 0.4, L / 2 - 0.4].map((x) =>
        [-1, 1].map((s) => (
          <mesh key={`${x}-${s}`} position={[x, 0.2, s * 1.7]} rotation-x={s * 0.35} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 1.0, 8]} />
            <meshStandardMaterial color="#b9b3a9" metalness={0.5} roughness={0.4} />
          </mesh>
        )),
      )}
      {/* Airlock node and a second module to the west */}
      <mesh position={[-8.4, C, 0]} castShadow receiveShadow>
        <sphereGeometry args={[2.0, 32, 24]} />
        <meshStandardMaterial color="#e7e2da" roughness={0.55} />
      </mesh>
      <mesh position={[-7.2, C - 0.2, 0]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[1.2, 1.2, 2.4, 32]} />
        <meshStandardMaterial color="#d8d2c8" roughness={0.6} />
      </mesh>
      <Module x={-15.2} length={10} materials={{ hull: m.hull }} />
      <SolarArray x={-15.2} length={9.4} />
      <Rover position={[5.5, 0, 8.5]} rotation={-0.7} />
      {/* Tyre tracks leading to the rover */}
      {[-0.6, 0.6].map((o) => (
        <mesh key={o} rotation-x={-Math.PI / 2} position={[2 + o * 0.6, 0.012, 11 + o]} rotation-z={0.7}>
          <planeGeometry args={[0.3, 18]} />
          <meshStandardMaterial color="#8e4729" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      ))}

      {/* Interior shell */}
      <group position={[0, C, 0]}>
        <mesh geometry={geo.wall} material={m.wall} receiveShadow />
        <mesh geometry={geo.glass} material={m.glass} />
        {ribs.map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation-y={Math.PI / 2} material={m.rib} castShadow>
            <torusGeometry args={[R - 0.02, 0.06, 8, 72]} />
          </mesh>
        ))}
        <mesh geometry={geo.bulkhead} material={m.cap} position={[2, 0, 0]} />
        <mesh position={[2, 0, 0]} rotation-y={Math.PI / 2}>
          <torusGeometry args={[R - 0.02, 0.09, 8, 72]} />
          <meshStandardMaterial color="#d9d2c6" />
        </mesh>
        {/* Window sill and head trim */}
        {[WIN_START, WIN_START + WIN_LEN].map((t) => (
          <mesh key={t} position={[0, Math.sin(t) * (R - 0.04), Math.cos(t) * (R - 0.04)]} material={m.rib}>
            <boxGeometry args={[L, 0.08, 0.12]} />
          </mesh>
        ))}
      </group>

      {/* Floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} material={m.floor} receiveShadow>
        <planeGeometry args={[L, 4.1]} />
      </mesh>

      {/* Ceiling cove lights */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 3.62, s * 0.95]} material={m.led}>
          <boxGeometry args={[L - 0.3, 0.03, 0.08]} />
        </mesh>
      ))}
      <Lamp position={[-4, 3.3, 0]} intensity={9} distance={8} bulb={0} color="#ffdcb0" />
      <Lamp position={[0, 3.3, 0]} intensity={9} distance={8} bulb={0} color="#ffdcb0" />
      <Lamp position={[4, 3.3, 0]} intensity={8} distance={7} bulb={0} color="#ffd6a6" />

      {/* Kitchen: counter, sink, hob, upper cabinets and a tall fridge */}
      <group>
        <mesh position={[-4.2, 0.44, -1.69]} material={m.walnut} castShadow receiveShadow>
          <boxGeometry args={[3.0, 0.88, 0.62]} />
        </mesh>
        <mesh position={[-4.2, 0.9, -1.67]} material={m.quartz} castShadow receiveShadow>
          <boxGeometry args={[3.04, 0.04, 0.68]} />
        </mesh>
        <mesh position={[-3.5, 0.915, -1.67]} material={m.dark}>
          <boxGeometry args={[0.6, 0.01, 0.45]} />
        </mesh>
        <mesh position={[-4.8, 0.9, -1.67]} material={m.steel}>
          <boxGeometry args={[0.5, 0.05, 0.38]} />
        </mesh>
        <mesh position={[-4.8, 1.12, -1.9]} rotation-x={-0.4} material={m.steel}>
          <torusGeometry args={[0.12, 0.015, 6, 16, Math.PI]} />
        </mesh>
        <mesh position={[-4.2, 2.05, -2.05]} rotation-x={0.25} material={m.walnut} castShadow>
          <boxGeometry args={[3.0, 0.7, 0.36]} />
        </mesh>
        <mesh position={[-4.2, 1.68, -1.94]} material={m.led}>
          <boxGeometry args={[2.9, 0.015, 0.03]} />
        </mesh>
        <RoundedBox args={[0.72, 2.1, 0.7]} radius={0.04} position={[-5.55, 1.05, -1.4]} material={m.steel} castShadow />
        {/* Little round dining table by the window */}
        <mesh position={[-3.9, 0.74, 1.0]} material={m.quartz} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.04, 32]} />
        </mesh>
        <mesh position={[-3.9, 0.37, 1.0]} material={m.steel}>
          <cylinderGeometry args={[0.04, 0.2, 0.72, 12]} />
        </mesh>
        {[-0.7, 0.7].map((dx) => (
          <group key={dx} position={[-3.9 + dx, 0, 0.85]}>
            <RoundedBox args={[0.42, 0.06, 0.42]} radius={0.02} position={[0, 0.46, 0]} material={m.leather} castShadow />
            <mesh position={[0, 0.23, 0]} material={m.steel}>
              <cylinderGeometry args={[0.03, 0.15, 0.46, 10]} />
            </mesh>
          </group>
        ))}
        <mesh position={[-3.95, 0.8, 0.95]} material={m.quartz}>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 12]} />
        </mesh>
      </group>

      {/* Lounge: sofa, coffee table, rug, poster and a plant */}
      <group>
        <RoundedBox args={[2.6, 0.42, 0.85]} radius={0.08} position={[-0.6, 0.21, -1.5]} material={m.fabric} castShadow receiveShadow />
        <RoundedBox args={[2.6, 0.5, 0.22]} radius={0.08} position={[-0.6, 0.62, -1.88]} rotation-x={-0.12} material={m.fabric} castShadow />
        {[-1.5, 0.3].map((x) => (
          <RoundedBox key={x} args={[0.2, 0.62, 0.85]} radius={0.07} position={[x - (x < 0 ? 0 : -0.0), 0.31, -1.5]} material={m.fabric} castShadow />
        ))}
        {[-1.2, -0.6, 0].map((x) => (
          <RoundedBox key={x} args={[0.5, 0.36, 0.14]} radius={0.06} position={[x, 0.62, -1.68]} rotation-x={-0.3} material={m.linen} castShadow />
        ))}
        <mesh position={[-0.6, 0.36, -0.35]} scale={[1.4, 1, 0.8]} material={m.quartz} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.05, 40]} />
        </mesh>
        <mesh position={[-0.6, 0.18, -0.35]} material={m.walnut}>
          <cylinderGeometry args={[0.18, 0.24, 0.34, 20]} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[-0.6, 0.005, -0.6]} scale={[1.5, 1, 1]} material={m.rug} receiveShadow>
          <circleGeometry args={[1.1, 48]} />
        </mesh>
        <mesh position={[-0.6, 1.85, -2.42]} rotation-x={0.17} material={m.poster}>
          <planeGeometry args={[0.6, 0.84]} />
        </mesh>
        <group position={[1.4, 0, -1.6]}>
          <mesh position={[0, 0.25, 0]} material={m.quartz} castShadow>
            <cylinderGeometry args={[0.2, 0.15, 0.5, 20]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.sin(i * 1.3) * 0.12, 0.62 + i * 0.07, Math.cos(i * 1.3) * 0.12]} material={m.plant} castShadow>
              <sphereGeometry args={[0.17 - i * 0.015, 10, 8]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Workspace facing the window */}
      <group>
        <mesh position={[0.9, 0.74, 1.6]} material={m.quartz} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.04, 0.6]} />
        </mesh>
        <mesh position={[0.9, 0.37, 1.85]} material={m.walnut}>
          <boxGeometry args={[1.5, 0.72, 0.06]} />
        </mesh>
        {[-0.35, 0.35].map((dx) => (
          <group key={dx} position={[0.9 + dx, 1.08, 1.72]} rotation-y={Math.PI + dx * 0.4}>
            <mesh material={m.dark} castShadow>
              <boxGeometry args={[0.62, 0.38, 0.03]} />
            </mesh>
            <mesh position={[0, 0, -0.017]} rotation-y={Math.PI} material={m.screen}>
              <planeGeometry args={[0.58, 0.34]} />
            </mesh>
          </group>
        ))}
        <group position={[0.9, 0, 0.95]}>
          <RoundedBox args={[0.5, 0.1, 0.5]} radius={0.04} position={[0, 0.48, 0]} material={m.linen} castShadow />
          <RoundedBox args={[0.5, 0.6, 0.08]} radius={0.04} position={[0, 0.85, -0.25]} rotation-x={0.15} material={m.linen} castShadow />
          <mesh position={[0, 0.24, 0]} material={m.steel}>
            <cylinderGeometry args={[0.03, 0.25, 0.48, 10]} />
          </mesh>
        </group>
      </group>

      {/* Bedroom behind the bulkhead */}
      <group>
        <RoundedBox args={[1.8, 0.36, 2.05]} radius={0.05} position={[4.3, 0.18, -0.9]} material={m.walnut} castShadow receiveShadow />
        <RoundedBox args={[1.72, 0.24, 1.98]} radius={0.1} position={[4.3, 0.46, -0.9]} material={m.linen} castShadow receiveShadow />
        <RoundedBox args={[1.76, 0.08, 1.3]} radius={0.04} position={[4.3, 0.6, -0.5]} material={m.linen} castShadow />
        <RoundedBox args={[1.78, 0.09, 0.5]} radius={0.04} position={[4.3, 0.64, 0.0]} material={m.throwMat} castShadow />
        {[-0.42, 0.42].map((dx) => (
          <RoundedBox key={dx} args={[0.7, 0.16, 0.36]} radius={0.07} position={[4.3 + dx, 0.66, -1.65]} rotation-x={-0.35} material={m.linen} castShadow />
        ))}
        <RoundedBox args={[1.9, 0.9, 0.12]} radius={0.05} position={[4.3, 0.95, -1.98]} rotation-x={0.12} material={m.fabric} castShadow />
        <mesh position={[4.3, 1.48, -2.04]} rotation-x={0.12} material={m.led}>
          <boxGeometry args={[1.8, 0.02, 0.02]} />
        </mesh>
        <mesh position={[5.55, 0.25, -1.4]} material={m.walnut} castShadow>
          <boxGeometry args={[0.45, 0.5, 0.42]} />
        </mesh>
        <Lamp position={[5.55, 0.68, -1.4]} intensity={2} distance={3} bulb={0.05} color="#ffcf8f" />
        {/* Porthole from inside */}
        <mesh position={[L / 2 - 0.02, C + 0.35, 0.2]} rotation-y={-Math.PI / 2}>
          <torusGeometry args={[0.64, 0.07, 10, 40]} />
          <meshStandardMaterial color="#cfc8bc" metalness={0.4} roughness={0.3} />
        </mesh>
      </group>

      {/* Airlock hatch from inside (west end) */}
      <mesh position={[-L / 2 + 0.03, 1.05, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[1.1, 2.05]} />
        <meshStandardMaterial color="#b9b3aa" metalness={0.5} roughness={0.35} bumpMap={bumpNoise(12, 5)} bumpScale={0.02} />
      </mesh>
      <mesh position={[-L / 2 + 0.05, 1.35, 0]} rotation-y={Math.PI / 2} material={m.glass}>
        <circleGeometry args={[0.18, 24]} />
      </mesh>
    </>
  );
}
