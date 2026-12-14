import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Lamp, Reflections, Rocks, SkyDome, Sun, Terrain, rng } from '../kit';
import { Block, Picture, Room } from '../rooms';
import { mottled, planks, tiles, weave, painted, label } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Classified Barracks, Area 51, 1962.
 * A plywood bunk room with a checkerboard floor, a radio desk and a map of
 * Nevada. Outside: the dry lake, a watchtower, a Quonset hut, an army truck
 * and a light in the sky that is definitely an ordinary aircraft.
 */

const W = 5.2;
const D = 4.2;
const H = 2.6;

const desert = (() => {
  return (x: number, z: number) => {
    const r = Math.hypot(x, z);
    const mountains = r > 220 ? Math.pow((r - 220) / 160, 1.6) * 70 * (0.6 + 0.4 * Math.sin(Math.atan2(z, x) * 5 + 1)) : 0;
    const ripple = Math.sin(x * 0.05) * Math.cos(z * 0.04) * 0.4;
    return mountains + (r > 30 ? ripple : 0) - 0.02;
  };
})();

function Saucer() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.05;
    if (ref.current) {
      ref.current.position.set(Math.cos(t) * 160, 70 + Math.sin(t * 3) * 6, Math.sin(t) * 120 + 60);
      ref.current.rotation.y += 0.02;
    }
  });
  return (
    <group ref={ref}>
      <mesh scale={[1, 0.25, 1]}>
        <sphereGeometry args={[4, 24, 12]} />
        <meshStandardMaterial color="#c9ccd1" metalness={0.9} roughness={0.2} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[Math.cos((i / 8) * Math.PI * 2) * 3.6, -0.3, Math.sin((i / 8) * Math.PI * 2) * 3.6]}>
          <sphereGeometry args={[0.35, 8, 6]} />
          <meshBasicMaterial color="#9dffcf" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Watchtower({ position, wood }: { position: Vec3; wood: THREE.Material }) {
  return (
    <group position={position}>
      {[
        [-1.4, -1.4],
        [1.4, -1.4],
        [-1.4, 1.4],
        [1.4, 1.4],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x * 0.8, 4.5, z * 0.8]} rotation={[z * -0.05, 0, x * 0.05]} material={wood} castShadow>
          <boxGeometry args={[0.2, 9, 0.2]} />
        </mesh>
      ))}
      {[2, 5].map((y) => (
        <group key={y}>
          <mesh position={[0, y, -1.2]} rotation-z={0.9} material={wood}>
            <boxGeometry args={[3.2, 0.1, 0.1]} />
          </mesh>
          <mesh position={[0, y, 1.2]} rotation-z={-0.9} material={wood}>
            <boxGeometry args={[3.2, 0.1, 0.1]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 9.1, 0]} material={wood} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.2, 3.4]} />
      </mesh>
      <mesh position={[0, 9.7, 0]} material={wood} castShadow>
        <boxGeometry args={[3.2, 1.0, 3.2]} />
      </mesh>
      <mesh position={[0, 10.5, 0]}>
        <boxGeometry args={[3.1, 0.6, 3.1]} />
        <meshStandardMaterial color="#9fb8c6" transparent opacity={0.3} />
      </mesh>
      <mesh position={[0, 11.0, 0]} rotation-y={Math.PI / 4} material={wood} castShadow>
        <coneGeometry args={[2.7, 0.8, 4]} />
      </mesh>
      <mesh position={[1.2, 11.3, 1.2]}>
        <cylinderGeometry args={[0.25, 0.3, 0.35, 12]} />
        <meshStandardMaterial color="#2f2f2f" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

function Quonset({ position, rotationY = 0, length = 14 }: { position: Vec3; rotationY?: number; length?: number }) {
  const mat = useMemo(() => {
    const t = painted('a51-corrugated', 64, 64, (ctx, w, h) => {
      for (let x = 0; x < w; x++) {
        const v = 150 + Math.sin((x / w) * Math.PI * 8) * 40;
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
        ctx.fillRect(x, 0, 1, h);
      }
    }).clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 4);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide });
  }, []);
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh rotation-z={Math.PI / 2} material={mat} castShadow receiveShadow>
        <cylinderGeometry args={[3.2, 3.2, length, 32, 1, true, 0, Math.PI]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * length) / 2, 0, 0]} rotation-y={s * Math.PI / 2}>
          <circleGeometry args={[3.2, 32, 0, Math.PI]} />
          <meshStandardMaterial color="#a8a39a" side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function Truck({ position, rotationY = 0 }: { position: Vec3; rotationY?: number }) {
  const olive = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4f5634', roughness: 0.8 }), []);
  const canvas = useMemo(() => new THREE.MeshStandardMaterial({ map: weave('#8b8458', 0.1, 30), roughness: 1 }), []);
  const tyre = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1d1d1b', roughness: 0.95 }), []);
  return (
    <group position={position} rotation-y={rotationY}>
      <RoundedBox args={[1.8, 1.3, 2.0]} radius={0.12} position={[2.2, 1.35, 0]} material={olive} castShadow />
      <mesh position={[3.15, 1.6, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[1.6, 0.6]} />
        <meshStandardMaterial color="#9fb6c2" metalness={0.5} roughness={0.1} />
      </mesh>
      <Block size={[4.2, 0.4, 2.2]} position={[-0.8, 0.9, 0]} material={olive} />
      <mesh position={[-0.8, 1.9, 0]} rotation-z={Math.PI / 2} scale={[1, 1, 1.1]} material={canvas} castShadow>
        <cylinderGeometry args={[1.0, 1.0, 4.2, 20, 1, false, 0, Math.PI]} />
      </mesh>
      {[2.2, -0.4, -1.8].map((x) =>
        [-1, 1].map((s) => (
          <mesh key={`${x}${s}`} position={[x, 0.5, s * 1.05]} rotation-x={Math.PI / 2} material={tyre} castShadow>
            <cylinderGeometry args={[0.5, 0.5, 0.35, 18]} />
          </mesh>
        )),
      )}
    </group>
  );
}

export default function Area51Scene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const ply = planks('#c7a26f', 5, 12).clone();
    ply.repeat.set(0.35, 0.5);
    ply.rotation = Math.PI / 2;
    ply.needsUpdate = true;
    const siding = planks('#8f8a7c', 8, 14).clone();
    siding.repeat.set(0.3, 0.6);
    siding.needsUpdate = true;
    const floor = tiles('#efe6d0', '#2b2b2b', '#55524c', 8).clone();
    floor.repeat.set(0.5, 0.5);
    floor.needsUpdate = true;
    return {
      ply: new THREE.MeshStandardMaterial({ map: ply, roughness: 0.75 }),
      siding: new THREE.MeshStandardMaterial({ map: siding, roughness: 0.9 }),
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.4 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#d9cdb3', roughness: 0.9 }),
      roof: new THREE.MeshStandardMaterial({ color: '#6b665d', roughness: 0.85 }),
      steel: new THREE.MeshStandardMaterial({ color: '#59605a', metalness: 0.6, roughness: 0.4 }),
      grey: new THREE.MeshStandardMaterial({ color: '#80857f', metalness: 0.5, roughness: 0.45 }),
      blanket: new THREE.MeshStandardMaterial({ map: weave('#5c5f3d', 0.12, 36), roughness: 1 }),
      sheet: new THREE.MeshStandardMaterial({ map: weave('#ece7da', 0.05), roughness: 0.95 }),
      wood: new THREE.MeshStandardMaterial({ map: planks('#7d5a38', 6, 3), roughness: 0.8 }),
      bakelite: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.3 }),
      tube: new THREE.MeshBasicMaterial({ color: '#f4fbff', toneMapped: false }),
      blind: new THREE.MeshStandardMaterial({ color: '#efe9da', roughness: 0.6, side: THREE.DoubleSide }),
      sand: mottled('#cdb58e', 0.16, 8, 6),
      sage: '#6f7a4c',
    };
  }, []);

  const map = useMemo(
    () =>
      painted('a51-map', 512, 384, (ctx, w, h) => {
        ctx.fillStyle = '#e8dcbc';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(90,70,40,0.25)';
        for (let i = 0; i < w; i += 32) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, h);
          ctx.stroke();
        }
        for (let j = 0; j < h; j += 32) {
          ctx.beginPath();
          ctx.moveTo(0, j);
          ctx.lineTo(w, j);
          ctx.stroke();
        }
        ctx.fillStyle = '#c7b48a';
        ctx.beginPath();
        ctx.moveTo(60, 40);
        ctx.lineTo(330, 40);
        ctx.lineTo(330, 120);
        ctx.lineTo(460, 330);
        ctx.lineTo(300, 350);
        ctx.lineTo(60, 120);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#6b4a2a';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.strokeStyle = '#c0262b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(300, 230, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#3a2a18';
        ctx.font = 'bold 30px "Courier New", monospace';
        ctx.fillText('NEVADA', 140, 110);
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.fillStyle = '#c0262b';
        ctx.fillText('[REDACTED]', 262, 275);
      }),
    [],
  );
  const sign = useMemo(
    () =>
      label('a51-sign', ['RESTRICTED AREA', 'PHOTOGRAPHY PROHIBITED'], {
        bg: '#f2efe6',
        fg: '#b3261e',
        size: 44,
        width: 640,
        height: 220,
        font: '800 44px "Helvetica Neue", Arial, sans-serif',
      }),
    [],
  );

  const sagebrush = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: lite ? 60 : 140 }, () => {
      const a = r() * Math.PI * 2;
      const d = 8 + Math.sqrt(r()) * 70;
      return [Math.cos(a) * d, 0.2, Math.sin(a) * d + 8, 0.3 + r() * 0.5] as [number, number, number, number];
    }).filter(([x, , z]) => !(Math.abs(x) < 6 && Math.abs(z) < 5));
  }, [lite]);

  return (
    <>
      <SkyDome top="#3f78c2" horizon="#e9dcc6" bottom="#cdb58e" sunDir={[0.6, 0.35, 0.7]} sunColor="#fff3dc" glow={0.9} />
      <fog attach="fog" args={['#e7d9bf', 90, 900]} />
      <hemisphereLight args={['#cfe1f5', '#b09468', 0.8]} />
      <Sun position={[24, 16, 28]} intensity={3.6} color="#fff1d6" shadows={!lite} extent={20} />
      <Reflections color="#fff4e2" intensity={0.4} />

      <Terrain height={desert} map={m.sand} color="#e2c79c" size={1200} segments={lite ? 100 : 180} repeat={160} />
      <Rocks count={lite ? 40 : 90} radius={80} minRadius={10} size={[0.1, 0.6]} color="#9c8463" seed={4} ground={desert} />
      {sagebrush.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s, s * 0.6, s]} castShadow>
          <icosahedronGeometry args={[0.6, 0]} />
          <meshStandardMaterial color={m.sage} roughness={1} flatShading />
        </mesh>
      ))}

      {/* Barracks room */}
      <Room
        w={W}
        d={D}
        h={H}
        wall={m.ply}
        floor={m.floor}
        ceiling={m.ceiling}
        outside={m.siding}
        openings={[
          { wall: 's', at: -0.8, y: 0.9, w: 1.1, h: 1.1 },
          { wall: 'e', at: 1.2, y: 0, w: 0.9, h: 2.05 },
          { wall: 'w', at: 0, y: 0.9, w: 1.0, h: 1.0 },
        ]}
      />
      {/* Gable roof */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, H + 0.55, s * (D / 4 + 0.15)]} rotation-x={s * 0.48} material={m.roof} castShadow>
          <boxGeometry args={[W + 0.8, 0.08, D / 2 + 0.75]} />
        </mesh>
      ))}
      <Block size={[0.2, 1.1, D]} position={[-W / 2 - 0.1, H + 0.5, 0]} material={m.siding} />
      <Block size={[0.2, 1.1, D]} position={[W / 2 + 0.1, H + 0.5, 0]} material={m.siding} />
      {/* Venetian blinds, half drawn */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-0.8, 2.0 - i * 0.07, D / 2 - 0.06]} rotation-x={0.7} material={m.blind}>
          <planeGeometry args={[1.12, 0.06]} />
        </mesh>
      ))}
      <Block size={[1.2, 0.05, 0.15]} position={[-0.8, 0.88, D / 2 - 0.08]} material={m.wood} />
      {/* Fluorescent fixture */}
      <Block size={[1.3, 0.06, 0.18]} position={[0, H - 0.05, 0]} material={m.grey} />
      <mesh position={[0, H - 0.1, 0]} rotation-z={Math.PI / 2} material={m.tube}>
        <cylinderGeometry args={[0.025, 0.025, 1.2, 8]} />
      </mesh>
      <Lamp position={[0, H - 0.3, 0]} intensity={5} distance={7} bulb={0} color="#eef6ff" />

      {/* Cot, footlocker, folding chair */}
      <group position={[-1.6, 0, -1.4]}>
        <Block size={[1.95, 0.04, 0.85]} position={[0, 0.48, 0]} material={m.steel} />
        {[
          [-0.95, -0.4],
          [0.95, -0.4],
          [-0.95, 0.4],
          [0.95, 0.4],
        ].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 0.45, z]} material={m.steel}>
            <cylinderGeometry args={[0.02, 0.02, 0.9, 6]} />
          </mesh>
        ))}
        <RoundedBox args={[1.9, 0.14, 0.82]} radius={0.04} position={[0, 0.57, 0]} material={m.blanket} castShadow receiveShadow />
        <RoundedBox args={[0.5, 0.12, 0.32]} radius={0.05} position={[-0.7, 0.68, 0]} material={m.sheet} castShadow />
        <Block size={[0.9, 0.38, 0.45]} position={[1.4, 0.19, 0.15]} material={m.blanket} />
        <Block size={[0.92, 0.03, 0.47]} position={[1.4, 0.38, 0.15]} material={m.wood} />
      </group>
      <group position={[1.0, 0, -0.3]} rotation-y={-0.4}>
        <Block size={[0.42, 0.03, 0.4]} position={[0, 0.45, 0]} material={m.steel} />
        <Block size={[0.42, 0.35, 0.03]} position={[0, 0.72, -0.2]} material={m.steel} />
        {[-0.18, 0.18].map((x) => (
          <mesh key={x} position={[x, 0.45, 0]} rotation-x={0.25} material={m.steel}>
            <cylinderGeometry args={[0.015, 0.015, 0.95, 6]} />
          </mesh>
        ))}
      </group>
      {/* Coat hooks with a field jacket */}
      <mesh position={[-2.55, 1.5, 0.9]} rotation-y={Math.PI / 2} material={m.blanket} castShadow>
        <boxGeometry args={[0.5, 0.75, 0.08]} />
      </mesh>

      {/* Radio desk on the north wall */}
      <group position={[1.2, 0, -D / 2 + 0.35]}>
        <Block size={[2.0, 0.05, 0.65]} position={[0, 0.74, 0]} material={m.grey} />
        <Block size={[0.5, 0.72, 0.6]} position={[-0.72, 0.36, 0]} material={m.grey} />
        <Block size={[0.6, 0.45, 0.35]} position={[0.5, 1.0, -0.1]} material={m.grey} />
        {[0.38, 0.62].map((x) => (
          <mesh key={x} position={[x, 1.08, 0.08]} rotation-x={Math.PI / 2} material={m.bakelite}>
            <cylinderGeometry args={[0.1, 0.1, 0.02, 20]} />
          </mesh>
        ))}
        <mesh position={[0.5, 0.88, 0.08]}>
          <planeGeometry args={[0.4, 0.06]} />
          <meshBasicMaterial color="#ffb34d" toneMapped={false} />
        </mesh>
        <Block size={[0.55, 0.22, 0.4]} position={[-0.3, 0.88, 0]} material={m.grey} />
        <Block size={[0.24, 0.08, 0.2]} position={[-0.75, 0.8, 0.1]} material={m.bakelite} />
        <mesh position={[-0.75, 0.88, 0.1]} rotation-z={Math.PI / 2} material={m.bakelite}>
          <capsuleGeometry args={[0.025, 0.18, 4, 8]} />
        </mesh>
        <Block size={[0.3, 0.02, 0.22]} position={[0.0, 0.78, 0.18]} material={m.sheet} />
        <pointLight position={[0.5, 1.0, 0.4]} color="#ffb34d" intensity={0.5} distance={2} />
      </group>
      <Picture position={[-0.6, 1.6, -D / 2 + 0.01]} w={1.1} h={0.82} map={map} frame={m.wood} />
      {/* Lockers on the east wall */}
      {[0, 1, 2].map((i) => (
        <Block key={i} size={[0.42, 1.8, 0.45]} position={[W / 2 - 0.25, 0.9, -1.4 + i * 0.44]} material={m.grey} />
      ))}

      {/* Outside: sign, watchtower, Quonset hut, truck and the "aircraft" */}
      <group position={[3.5, 0, 6]}>
        <mesh position={[0, 1.4, 0]} rotation-y={Math.PI}>
          <planeGeometry args={[1.6, 0.55]} />
          <meshStandardMaterial map={sign} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        {[-0.7, 0.7].map((x) => (
          <Block key={x} size={[0.08, 1.6, 0.08]} position={[x, 0.8, 0.02]} material={m.wood} />
        ))}
      </group>
      {/* Chain-link fence line */}
      <mesh position={[0, 1.1, 16]}>
        <planeGeometry args={[80, 2.2]} />
        <meshStandardMaterial color="#9aa0a2" transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 21 }, (_, i) => (
        <Block key={i} size={[0.07, 2.3, 0.07]} position={[-40 + i * 4, 1.15, 16]} material={m.steel} />
      ))}
      <Watchtower position={[12, 0, 22]} wood={m.wood} />
      <Quonset position={[-16, 0, 6]} rotationY={0.2} />
      <Truck position={[-6, 0, 10]} rotationY={0.4} />
      <Saucer />
    </>
  );
}
