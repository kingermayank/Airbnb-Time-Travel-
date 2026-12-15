import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { Lamp, Reflections, SkyDome, Sun, Terrain, Water, glassMaterial, hills, rng } from '../kit';
import { Block, Room } from '../rooms';
import { mottled, planks, weave, painted } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Federation Ambassador Suite, Earth, 2364 CE.
 * A bright diplomatic suite on the academy campus with a wall of glass over
 * the bay. The red suspension bridge spans the strait to the headlands while
 * the morning fog lifts. A round council table for six sits by the garden.
 */

const W = 11;
const D = 8;
const H = 3.6;

function Bridge({ position, rotationY }: { position: Vec3; rotationY: number }) {
  const red = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c0362c', roughness: 0.55, metalness: 0.2 }), []);
  const span = 1280;
  const towerH = 227;
  const deckY = 67;
  const cable = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const x = -span / 2 + t * span;
      const y = deckY + 6 + (towerH - deckY - 6) * Math.pow((2 * t - 1), 2);
      pts.push(new THREE.Vector3(x, y, 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 128, 1.4, 6, false);
  }, []);
  const hangers = useMemo(() => {
    const out: { x: number; h: number }[] = [];
    for (let x = -span / 2 + 20; x < span / 2; x += 25) {
      const t = (x + span / 2) / span;
      const y = deckY + 6 + (towerH - deckY - 6) * Math.pow(2 * t - 1, 2);
      out.push({ x, h: y - deckY });
    }
    return out;
  }, []);
  return (
    <group position={position} rotation-y={rotationY}>
      {[-span / 2, span / 2].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-12, 12].map((z) => (
            <mesh key={z} position={[0, towerH / 2, z]} material={red}>
              <boxGeometry args={[9, towerH, 7]} />
            </mesh>
          ))}
          {[90, 140, 185, 220].map((y) => (
            <mesh key={y} position={[0, y, 0]} material={red}>
              <boxGeometry args={[7, 8, 24]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, deckY, 0]} material={red}>
        <boxGeometry args={[span + 600, 7, 28]} />
      </mesh>
      {[-13, 13].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh geometry={cable} material={red} />
          {hangers.map((h, i) => (
            <mesh key={i} position={[h.x, deckY + h.h / 2, 0]} material={red}>
              <boxGeometry args={[0.5, h.h, 0.5]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Low morning fog drifting through the strait: soft billboards, no downloads. */
function FogBank() {
  const tex = useMemo(
    () =>
      painted('federation-fog', 256, 128, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(255,255,255,0.9)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
    [],
  );
  const puffs = useMemo(() => {
    const r = rng(33);
    return Array.from({ length: 26 }, () => ({
      p: [-1400 + r() * 2200, -5 + r() * 30, -1300 - r() * 700] as Vec3,
      s: 300 + r() * 400,
    }));
  }, []);
  return (
    <group>
      {puffs.map((f, i) => (
        <mesh key={i} position={f.p}>
          <planeGeometry args={[f.s, f.s * 0.3]} />
          <meshBasicMaterial map={tex} transparent opacity={0.55} depthWrite={false} color="#f6f9fb" />
        </mesh>
      ))}
    </group>
  );
}

const headlands = (() => {
  const h = hills(90, 0.0045, 31);
  return (x: number, z: number) => {
    // Water in the bay (south of z = -1800), hills on the far shore.
    const shore = -1800 + Math.sin(x * 0.002) * 200;
    return z < shore ? Math.max(-30, h(x, z) + (shore - z) * 0.12 + 20) : -30;
  };
})();

export default function FederationScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const floor = planks('#c7a37a', 8, 33).clone();
    floor.repeat.set(2.2, 1.6);
    floor.needsUpdate = true;
    const wall = mottled('#f1ede6', 0.04, 4, 6).clone();
    wall.repeat.set(0.3, 0.3);
    wall.needsUpdate = true;
    return {
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.35 }),
      wall: new THREE.MeshStandardMaterial({ map: wall, roughness: 0.75 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.9 }),
      outside: new THREE.MeshStandardMaterial({ color: '#e8e3d8', roughness: 0.7 }),
      glass: glassMaterial('#dfeef5', 0.07),
      frame: new THREE.MeshStandardMaterial({ color: '#b7b2a6', metalness: 0.7, roughness: 0.3 }),
      sofa: new THREE.MeshStandardMaterial({ map: weave('#c9cfd4', 0.06), roughness: 0.95 }),
      accent: new THREE.MeshStandardMaterial({ map: weave('#2f5b8a', 0.1), roughness: 0.9 }),
      stone: new THREE.MeshStandardMaterial({ color: '#e8e5df', roughness: 0.25 }),
      dark: new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.4, metalness: 0.4 }),
      green: new THREE.MeshStandardMaterial({ map: mottled('#5d8a4a', 0.3, 8, 3), roughness: 1 }),
      plant: new THREE.MeshStandardMaterial({ color: '#3f7a3e', roughness: 0.8 }),
      gold: new THREE.MeshStandardMaterial({ color: '#c9a35a', metalness: 0.9, roughness: 0.25 }),
      land: mottled('#7f8f55', 0.3, 6, 17),
    };
  }, []);

  const roofs = useMemo(() => {
    const r = rng(27);
    return Array.from({ length: 10 }, (_, i) => ({
      p: [-60 + i * 14 + r() * 6, -6 - r() * 4, -30 - r() * 40] as Vec3,
      s: [10 + r() * 6, 5, 8 + r() * 6] as Vec3,
    }));
  }, []);

  return (
    <>
      <SkyDome top="#5d95d6" horizon="#e8f0f4" bottom="#7a8f96" sunDir={[0.5, 0.55, 0.4]} sunColor="#fffaf0" glow={0.8} />
      <fog attach="fog" args={['#dfe9ee', 300, 3200]} />
      <hemisphereLight args={['#e6f2ff', '#8a9a7a', 0.9]} />
      <Sun position={[20, 24, 18]} intensity={3.2} color="#fff8ec" shadows={!lite} extent={16} />
      <Reflections color="#ffffff" intensity={0.6} />

      <Water size={[9000, 9000]} position={[0, -20, 0]} color="#2f5f78" roughness={0.12} repeat={400} speed={0.01} bump={0.05} />
      <Terrain height={headlands} map={m.land} color="#a3a77a" size={7000} segments={lite ? 90 : 160} repeat={300} position={[0, 0, -2600]} />
      <Bridge position={[-500, -20, -1500]} rotationY={0.35} />
      <FogBank />

      {/* Planted roofs of the residence below */}
      {roofs.map((r, i) => (
        <group key={i} position={r.p}>
          <mesh material={m.outside} receiveShadow>
            <boxGeometry args={r.s} />
          </mesh>
          <mesh position={[0, r.s[1] / 2 + 0.15, 0]} material={m.green} receiveShadow>
            <boxGeometry args={[r.s[0] - 0.4, 0.3, r.s[2] - 0.4]} />
          </mesh>
        </group>
      ))}
      {/* Top sits just under the suite floor so the two never fight. */}
      <mesh position={[0, -10.08, 6]} material={m.outside}>
        <boxGeometry args={[30, 20, 30]} />
      </mesh>

      {/* Suite shell: north wall is glass */}
      <Room w={W} d={D} h={H} wall={m.wall} floor={m.floor} ceiling={m.ceiling} outside={m.outside} skip={['n']} openings={[{ wall: 'e', at: 1.6, y: 0, w: 1.2, h: 2.4 }]} />
      <mesh position={[0, H / 2, -D / 2]} material={m.glass}>
        <planeGeometry args={[W, H]} />
      </mesh>
      {[-W / 2, -W / 4, 0, W / 4, W / 2].map((x) => (
        <Block key={x} size={[0.06, H, 0.1]} position={[x, H / 2, -D / 2]} material={m.frame} />
      ))}
      <Block size={[W, 0.08, 0.12]} position={[0, H - 0.04, -D / 2]} material={m.frame} />
      {/* Terrace outside the glass */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -D / 2 - 2.5]} material={m.stone} receiveShadow>
        <planeGeometry args={[W + 4, 5]} />
      </mesh>
      <mesh position={[0, 0.5, -D / 2 - 5]} material={m.glass}>
        <planeGeometry args={[W + 4, 1]} />
      </mesh>
      {[-5, -2, 1, 4.5].map((x) => (
        <group key={x} position={[x, 0, -D / 2 - 4]}>
          <Block size={[1.2, 0.5, 0.8]} position={[0, 0.25, 0]} material={m.stone} />
          <mesh position={[0, 0.75, 0]} material={m.plant} castShadow>
            <sphereGeometry args={[0.55, 12, 10]} />
          </mesh>
        </group>
      ))}

      {/* Lighting */}
      <Block size={[W - 1, 0.04, 0.1]} position={[0, H - 0.1, 0]} material={new THREE.MeshBasicMaterial({ color: '#fff6e6', toneMapped: false })} />
      <Lamp position={[-2.5, H - 0.4, 1]} intensity={4} distance={8} bulb={0} color="#fff1dc" />
      <Lamp position={[2.5, H - 0.4, 1]} intensity={4} distance={8} bulb={0} color="#fff1dc" />

      {/* Reception salon: a long low sofa and armchairs facing the bay */}
      <group position={[-1.5, 0, 1.2]}>
        <RoundedBox args={[3.4, 0.4, 0.95]} radius={0.1} position={[0, 0.22, 0]} material={m.sofa} castShadow receiveShadow />
        <RoundedBox args={[3.4, 0.45, 0.22]} radius={0.1} position={[0, 0.6, 0.42]} material={m.sofa} castShadow />
        {[-1, 0, 1].map((i) => (
          <RoundedBox key={i} args={[0.5, 0.36, 0.14]} radius={0.06} position={[i * 1.1, 0.58, 0.26]} rotation-x={-0.3} material={m.accent} castShadow />
        ))}
        <mesh position={[0, 0.34, -1.2]} scale={[1.6, 1, 0.7]} material={m.stone} castShadow receiveShadow>
          <cylinderGeometry args={[0.7, 0.7, 0.06, 48]} />
        </mesh>
        <mesh position={[0, 0.16, -1.2]} material={m.dark}>
          <cylinderGeometry args={[0.15, 0.3, 0.32, 16]} />
        </mesh>
        {/* Sculpture of a stylised starship on the table */}
        <mesh position={[0.4, 0.45, -1.2]} rotation-x={Math.PI / 2} material={m.gold}>
          <cylinderGeometry args={[0.16, 0.16, 0.03, 32]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.4 + s * 0.1, 0.52, -1.05]} rotation-z={Math.PI / 2} material={m.gold}>
            <capsuleGeometry args={[0.02, 0.22, 4, 8]} />
          </mesh>
        ))}
      </group>
      {/* Council table for six */}
      <group position={[3.2, 0, -0.6]}>
        <mesh position={[0, 0.74, 0]} material={m.stone} castShadow receiveShadow>
          <cylinderGeometry args={[1.0, 1.0, 0.05, 48]} />
        </mesh>
        <mesh position={[0, 0.37, 0]} material={m.dark}>
          <cylinderGeometry args={[0.12, 0.35, 0.74, 16]} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35]} rotation-y={-a - Math.PI / 2}>
              <RoundedBox args={[0.5, 0.1, 0.48]} radius={0.04} position={[0, 0.47, 0]} material={m.accent} castShadow />
              <RoundedBox args={[0.5, 0.5, 0.08]} radius={0.04} position={[0, 0.78, 0.22]} material={m.accent} castShadow />
              <mesh position={[0, 0.23, 0]} material={m.dark}>
                <cylinderGeometry args={[0.03, 0.2, 0.46, 10]} />
              </mesh>
            </group>
          );
        })}
      </group>
      {/* Tall plants and a wall display */}
      {[-W / 2 + 0.6, W / 2 - 0.6].map((x) => (
        <group key={x} position={[x, 0, D / 2 - 0.7]}>
          <mesh position={[0, 0.3, 0]} material={m.stone}>
            <cylinderGeometry args={[0.3, 0.24, 0.6, 20]} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[Math.sin(i * 1.6) * 0.2, 1.0 + i * 0.3, Math.cos(i * 1.6) * 0.2]} material={m.plant} castShadow>
              <sphereGeometry args={[0.32 - i * 0.04, 10, 8]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-1.5, 1.8, D / 2 - 0.02]} rotation-y={Math.PI}>
        <planeGeometry args={[2.4, 1.2]} />
        <meshBasicMaterial color="#123a5a" toneMapped={false} />
      </mesh>
      <mesh position={[-1.5, 1.8, D / 2 - 0.03]} rotation-y={Math.PI}>
        <ringGeometry args={[0.3, 0.34, 48]} />
        <meshBasicMaterial color="#8fd0ff" toneMapped={false} />
      </mesh>
    </>
  );
}
