import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Lamp, Reflections, Rocks, SkyDome, Sun, Terrain, glassMaterial } from '../kit';
import { Block, Room } from '../rooms';
import { fbm, mottled, planks, tiles, weave, painted } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Lunar Hilton Penthouse, Moon, 2156 CE.
 * A top-floor salon whose whole north side is glass. Earth hangs over the
 * Sea of Tranquility; a balcony with a telescope sits outside the glass.
 * The robot butler waits by the dining nook.
 */

const W = 11;
const D = 7.5;
const H = 3.3;
const FLOOR_Y = 12; // the penthouse sits high on the ridge

const craters: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) out.push([(r() - 0.5) * 900, (r() - 0.2) * 700, 4 + Math.pow(r(), 3) * 60]);
  return out;
})();

function moonHeight(x: number, z: number) {
  let h = (fbm(x * 0.0007 + 0.5, z * 0.0007 + 0.5, 4, 5, 3) - 0.5) * 30;
  for (const [cx, cz, cr] of craters) {
    const d = Math.hypot(x - cx, z - cz) / cr;
    if (d < 1.4) h += d < 1 ? -(1 - d * d) * cr * 0.25 : Math.sin((d - 1) / 0.4 * Math.PI) * cr * 0.06;
  }
  // Keep the ground under the hotel flat.
  const near = Math.hypot(x, z - 10);
  return near < 30 ? h * (near / 30) : h;
}

function Earth() {
  const ref = useRef<THREE.Mesh>(null);
  const map = useMemo(
    () =>
      painted('lunar-earth', 1024, 512, (ctx, w, h) => {
        const img = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const u = x / w;
            const v = y / h;
            const lat = Math.abs(v - 0.5) * 2;
            const land = fbm(u, v, 3, 6, 41) + (lat > 0.85 ? 0.3 : 0);
            const cloud = fbm(u * 1.0, v, 5, 5, 77);
            let c: number[];
            if (lat > 0.88) c = [240, 244, 248];
            else if (land > 0.56) c = land > 0.66 ? [150, 130, 90] : [70, 110, 60];
            else c = [25, 70 + land * 40, 140 + land * 60];
            const cl = Math.max(0, (cloud - 0.52) * 3.2);
            c = c.map((ch) => ch + (250 - ch) * Math.min(1, cl));
            const i = (y * w + x) * 4;
            img.data[i] = c[0];
            img.data[i + 1] = c[1];
            img.data[i + 2] = c[2];
            img.data[i + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      }),
    [],
  );
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.01;
  });
  return (
    <group position={[-120, 150, -620]}>
      <mesh ref={ref} rotation-z={0.4}>
        <sphereGeometry args={[70, 64, 32]} />
        <meshStandardMaterial map={map} roughness={0.7} emissive="#1b3a6b" emissiveIntensity={0.15} />
      </mesh>
      <mesh>
        <sphereGeometry args={[74, 48, 24]} />
        <meshBasicMaterial color="#6fb6ff" transparent opacity={0.18} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function RobotButler({ position, rotationY = 0 }: { position: Vec3; rotationY?: number }) {
  const head = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (head.current) head.current.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.5;
  });
  const shell = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f2f2f0', metalness: 0.3, roughness: 0.25 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#202226', metalness: 0.6, roughness: 0.3 }), []);
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position={[0, 0.65, 0]} material={shell} castShadow>
        <capsuleGeometry args={[0.28, 0.6, 8, 20]} />
      </mesh>
      <mesh position={[0, 0.12, 0]} material={dark}>
        <cylinderGeometry args={[0.3, 0.34, 0.24, 24]} />
      </mesh>
      <group ref={head} position={[0, 1.35, 0]}>
        <mesh material={shell} castShadow>
          <sphereGeometry args={[0.2, 24, 16]} />
        </mesh>
        <mesh position={[0, 0.02, 0.16]} rotation-x={-0.1}>
          <boxGeometry args={[0.24, 0.06, 0.08]} />
          <meshBasicMaterial color="#7fe3ff" toneMapped={false} />
        </mesh>
      </group>
      {/* Arms holding a tray with breakfast */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.3, 0.85, 0.22]} rotation-x={-1.2} material={dark}>
          <capsuleGeometry args={[0.05, 0.35, 4, 8]} />
        </mesh>
      ))}
      <mesh position={[0, 0.9, 0.48]} material={dark}>
        <boxGeometry args={[0.6, 0.02, 0.36]} />
      </mesh>
      <mesh position={[-0.12, 0.95, 0.48]} material={shell}>
        <cylinderGeometry args={[0.1, 0.08, 0.04, 20]} />
      </mesh>
      <mesh position={[0.15, 0.97, 0.5]} material={shell}>
        <cylinderGeometry args={[0.04, 0.035, 0.1, 12]} />
      </mesh>
    </group>
  );
}

export default function LunarScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const floor = tiles('#3a3936', '#34332f', '#262522', 4).clone();
    floor.repeat.set(0.5, 0.5);
    floor.needsUpdate = true;
    const wall = mottled('#e9e3d8', 0.05, 4, 2).clone();
    wall.repeat.set(0.3, 0.3);
    wall.needsUpdate = true;
    return {
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.18, metalness: 0.1 }),
      wall: new THREE.MeshStandardMaterial({ map: wall, roughness: 0.7 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#efebe4', roughness: 0.9 }),
      outside: new THREE.MeshStandardMaterial({ color: '#cfcac0', roughness: 0.8 }),
      glass: glassMaterial('#d8e6f0', 0.08),
      frame: new THREE.MeshStandardMaterial({ color: '#2a2a2c', metalness: 0.7, roughness: 0.3 }),
      sofa: new THREE.MeshStandardMaterial({ map: weave('#d9d2c5', 0.07), roughness: 0.95 }),
      leather: new THREE.MeshStandardMaterial({ color: '#7a4a2c', roughness: 0.45 }),
      walnut: new THREE.MeshStandardMaterial({ map: planks('#5b3a24', 8, 4), roughness: 0.4 }),
      stone: new THREE.MeshStandardMaterial({ color: '#efece6', roughness: 0.2 }),
      brass: new THREE.MeshStandardMaterial({ color: '#c9a35a', metalness: 0.9, roughness: 0.25 }),
      burgundy: new THREE.MeshStandardMaterial({ map: weave('#6e1e2a', 0.12), roughness: 0.9 }),
      led: new THREE.MeshBasicMaterial({ color: '#ffe6c2', toneMapped: false }),
      regolith: mottled('#8f8c86', 0.25, 8, 5),
    };
  }, []);

  const sofaArc = useMemo(() => Array.from({ length: 7 }, (_, i) => -0.75 + (i / 6) * 1.5), []);

  return (
    <>
      <SkyDome top="#000000" horizon="#05070c" bottom="#000000" sunDir={[0.8, 0.25, -0.2]} sunColor="#ffffff" sunSize={0.8} glow={0.4} stars={1} />
      <ambientLight intensity={0.05} />
      <hemisphereLight args={['#33435e', '#3a3a3a', 0.35]} />
      <Sun position={[40, 14, -10]} intensity={4.2} color="#ffffff" shadows={!lite} extent={16} />
      <Reflections color="#ffffff" intensity={0.45} />
      <Earth />

      {/* Lunar surface far below, with craters and boulders */}
      <Terrain height={moonHeight} map={m.regolith} color="#a19d96" size={1400} segments={lite ? 120 : 220} repeat={200} position={[0, 0, -200]} />
      <Rocks count={lite ? 60 : 140} radius={120} minRadius={12} center={[0, 0, -40]} size={[0.3, 3]} color="#76736d" seed={23} ground={moonHeight} />

      {/* The hotel's ridge-top block under the penthouse */}
      <mesh position={[0, FLOOR_Y / 2 - 0.2, 4]} material={m.outside} receiveShadow castShadow>
        <boxGeometry args={[W + 6, FLOOR_Y, D + 10]} />
      </mesh>

      <group position={[0, FLOOR_Y, 0]}>
        {/* Salon shell with the whole north side open to glass */}
        <Room w={W} d={D} h={H} wall={m.wall} floor={m.floor} ceiling={m.ceiling} outside={m.outside} skip={['n']} openings={[{ wall: 'e', at: 1.5, y: 0, w: 1.1, h: 2.3 }]} />
        <mesh position={[0, H / 2, -D / 2]} material={m.glass}>
          <planeGeometry args={[W, H]} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <Block key={i} size={[0.08, H, 0.12]} position={[-W / 2 + (i * W) / 5, H / 2, -D / 2]} material={m.frame} />
        ))}
        <Block size={[W, 0.1, 0.14]} position={[0, H - 0.05, -D / 2]} material={m.frame} />
        {/* Ceiling cove */}
        <mesh position={[0, H - 0.18, -D / 2 + 0.4]} material={m.led}>
          <boxGeometry args={[W - 0.4, 0.02, 0.05]} />
        </mesh>
        <Lamp position={[-2.5, H - 0.4, 0]} intensity={6} distance={8} bulb={0} color="#ffe2bd" />
        <Lamp position={[2.5, H - 0.4, 0]} intensity={6} distance={8} bulb={0} color="#ffe2bd" />

        {/* Curved sofa facing Earth, chairs and a stone coffee table */}
        <group position={[-1.2, 0, 0.6]}>
          {sofaArc.map((a, i) => (
            <group key={i} rotation-y={a} >
              <RoundedBox args={[0.75, 0.42, 0.9]} radius={0.08} position={[0, 0.21, 2.0]} material={m.sofa} castShadow receiveShadow />
              <RoundedBox args={[0.75, 0.5, 0.22]} radius={0.08} position={[0, 0.62, 2.4]} rotation-x={-0.12} material={m.sofa} castShadow />
            </group>
          ))}
          <RoundedBox args={[0.6, 0.35, 0.14]} radius={0.07} position={[-0.4, 0.6, 1.95]} rotation-x={-0.3} material={m.burgundy} castShadow />
          <mesh position={[0, 0.36, 0.3]} material={m.stone} castShadow receiveShadow>
            <cylinderGeometry args={[0.75, 0.75, 0.06, 40]} />
          </mesh>
          <mesh position={[0, 0.17, 0.3]} material={m.walnut}>
            <cylinderGeometry args={[0.35, 0.45, 0.34, 24]} />
          </mesh>
          {/* A book and a small Earth globe */}
          <mesh position={[0.25, 0.41, 0.2]} rotation-y={0.4}>
            <boxGeometry args={[0.24, 0.04, 0.32]} />
            <meshStandardMaterial color="#244a6b" roughness={0.6} />
          </mesh>
          <mesh position={[-0.3, 0.48, 0.35]}>
            <sphereGeometry args={[0.1, 20, 14]} />
            <meshStandardMaterial color="#3d78b8" roughness={0.4} />
          </mesh>
        </group>
        {[
          [1.9, -0.4, -2.3],
          [2.4, 1.3, -1.6],
        ].map(([x, z, r], i) => (
          <group key={i} position={[x, 0, z]} rotation-y={r}>
            <RoundedBox args={[0.8, 0.42, 0.8]} radius={0.1} position={[0, 0.25, 0]} material={m.leather} castShadow receiveShadow />
            <RoundedBox args={[0.8, 0.55, 0.18]} radius={0.08} position={[0, 0.65, 0.33]} rotation-x={-0.15} material={m.leather} castShadow />
            {[-0.37, 0.37].map((ax) => (
              <RoundedBox key={ax} args={[0.12, 0.35, 0.8]} radius={0.05} position={[ax, 0.5, 0]} material={m.leather} />
            ))}
          </group>
        ))}

        {/* Dining nook, bar and the butler */}
        <group position={[-4, 0, -1.2]}>
          <mesh position={[0, 0.74, 0]} material={m.stone} castShadow receiveShadow>
            <cylinderGeometry args={[0.6, 0.6, 0.05, 36]} />
          </mesh>
          <mesh position={[0, 0.37, 0]} material={m.walnut}>
            <cylinderGeometry args={[0.08, 0.3, 0.74, 16]} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2 + 0.5;
            return (
              <RoundedBox key={i} args={[0.45, 0.08, 0.45]} radius={0.03} position={[Math.cos(a) * 0.85, 0.46, Math.sin(a) * 0.85]} material={m.burgundy} castShadow />
            );
          })}
        </group>
        <Block size={[2.6, 1.05, 0.6]} position={[-3.9, 0.525, D / 2 - 0.35]} material={m.walnut} />
        <Block size={[2.7, 0.04, 0.66]} position={[-3.9, 1.07, D / 2 - 0.35]} material={m.stone} />
        <RobotButler position={[-2.7, 0, 0.6]} rotationY={-2.4} />

        {/* Rug and a sculpture lamp */}
        <mesh rotation-x={-Math.PI / 2} position={[-1.2, 0.004, 1.2]} material={m.burgundy} receiveShadow>
          <circleGeometry args={[2.0, 48]} />
        </mesh>
        <mesh position={[4.6, 0.75, 2.6]} material={m.brass} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.5, 8]} />
        </mesh>
        <mesh position={[4.6, 1.55, 2.6]}>
          <sphereGeometry args={[0.18, 20, 14]} />
          <meshStandardMaterial color="#fff2dc" emissive="#ffd7a0" emissiveIntensity={1.4} />
        </mesh>
        <Lamp position={[4.6, 1.55, 2.6]} intensity={2.5} distance={5} bulb={0} color="#ffd7a0" />

        {/* Observation balcony outside the glass */}
        <group position={[0, 0, -D / 2 - 1.6]}>
          <mesh rotation-x={-Math.PI / 2} material={m.floor} receiveShadow>
            <planeGeometry args={[W, 3.2]} />
          </mesh>
          <Block size={[W, 0.25, 3.2]} position={[0, -0.13, 0]} material={m.outside} />
          <mesh position={[0, 0.55, -1.6]} material={m.glass}>
            <planeGeometry args={[W, 1.1]} />
          </mesh>
          <Block size={[W, 0.05, 0.08]} position={[0, 1.1, -1.6]} material={m.frame} />
          {/* Telescope on a tripod and two glasses of champagne */}
          <group position={[2.6, 0, -0.6]}>
            {[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25]} rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]} material={m.frame}>
                  <cylinderGeometry args={[0.02, 0.02, 1.1, 6]} />
                </mesh>
              );
            })}
            <mesh position={[0, 1.25, 0]} rotation={[0.9, 0.4, 0]} material={m.brass} castShadow>
              <cylinderGeometry args={[0.09, 0.07, 1.1, 20]} />
            </mesh>
          </group>
          <Block size={[0.7, 0.7, 0.7]} position={[1.4, 0.35, -0.4]} material={m.stone} />
          {[1.3, 1.5].map((x) => (
            <group key={x} position={[x, 0.7, -0.4]}>
              <mesh position={[0, 0.08, 0]} material={m.glass}>
                <cylinderGeometry args={[0.012, 0.012, 0.16, 6]} />
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.035, 0.02, 0.12, 12]} />
                <meshStandardMaterial color="#f2d27a" transparent opacity={0.7} roughness={0.1} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Hotel rover parked below */}
      <group position={[-9, 0.1, -16]} rotation-y={0.6}>
        <RoundedBox args={[3, 1, 1.8]} radius={0.15} position={[0, 1.1, 0]} material={m.stone} castShadow />
        {[-1, 0, 1].map((x) =>
          [-1, 1].map((s) => (
            <mesh key={`${x}${s}`} position={[x * 1.1, 0.45, s * 1.0]} rotation-x={Math.PI / 2} material={m.frame}>
              <cylinderGeometry args={[0.45, 0.45, 0.3, 18]} />
            </mesh>
          )),
        )}
      </group>
    </>
  );
}
