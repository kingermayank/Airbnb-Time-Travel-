import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { Lamp, Reflections, SkyDome, Sun, glassMaterial, rng } from '../kit';
import { Block, Picture } from '../rooms';
import { bricks, mottled, planks, tiles, weave, painted } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Resistance Safehouse Loft, Berlin, 1944.
 * An attic under a steep roof above a bookshop. A green tiled stove, a
 * wireless on the table under the eaves, a bed and folded cots, and a gable
 * window looking over the rooftops at dusk.
 */

const W = 7; // along x, gable ends at x = ±W/2
const D = 5.6; // along z
const KNEE = 0.9;
const RIDGE = 3.4;

function gableShape(hole?: { x: number; y: number; w: number; h: number }) {
  const s = new THREE.Shape();
  s.moveTo(-D / 2, 0);
  s.lineTo(D / 2, 0);
  s.lineTo(D / 2, KNEE);
  s.lineTo(0, RIDGE);
  s.lineTo(-D / 2, KNEE);
  s.lineTo(-D / 2, 0);
  if (hole) {
    const p = new THREE.Path();
    p.moveTo(hole.x - hole.w / 2, hole.y);
    p.lineTo(hole.x + hole.w / 2, hole.y);
    p.lineTo(hole.x + hole.w / 2, hole.y + hole.h);
    p.lineTo(hole.x - hole.w / 2, hole.y + hole.h);
    p.lineTo(hole.x - hole.w / 2, hole.y);
    s.holes.push(p);
  }
  return new THREE.ShapeGeometry(s);
}

function Rooftops({ lite }: { lite: boolean }) {
  const items = useMemo(() => {
    const r = rng(19);
    const out: { p: Vec3; w: number; d: number; h: number; ry: number }[] = [];
    for (let i = 0; i < (lite ? 40 : 80); i++) {
      const x = 14 + r() * 150;
      const z = (r() - 0.5) * 220;
      out.push({ p: [x, 0, z], w: 10 + r() * 14, d: 12 + r() * 10, h: 4 + r() * 10, ry: Math.round(r()) * (Math.PI / 2) });
    }
    return out;
  }, [lite]);
  const tile = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6e3a2c', roughness: 0.9 }), []);
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8a8073', roughness: 0.95 }), []);
  const lit = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffb35a', toneMapped: false }), []);
  return (
    <group position={[0, -12, 0]}>
      {items.map((b, i) => (
        <group key={i} position={b.p} rotation-y={b.ry}>
          <mesh position={[0, b.h / 2, 0]} material={wall}>
            <boxGeometry args={[b.w, b.h, b.d]} />
          </mesh>
          <mesh position={[0, b.h + 2, 0]} rotation-y={Math.PI / 4} scale={[b.w / 1.414, 1, b.d / 1.414]} material={tile}>
            <coneGeometry args={[1, 4, 4]} />
          </mesh>
          <mesh position={[b.w * 0.25, b.h + 3, b.d * 0.1]} material={wall}>
            <boxGeometry args={[0.7, 2, 0.7]} />
          </mesh>
          {i % 4 === 0 && (
            <mesh position={[b.w / 2 + 0.01, b.h * 0.6, 0]} rotation-y={Math.PI / 2} material={lit}>
              <planeGeometry args={[1, 1.2]} />
            </mesh>
          )}
        </group>
      ))}
      {/* A church spire on the skyline */}
      <mesh position={[120, 30, -40]} material={tile}>
        <coneGeometry args={[4, 40, 8]} />
      </mesh>
      <mesh position={[120, 6, -40]} material={wall}>
        <boxGeometry args={[9, 22, 9]} />
      </mesh>
    </group>
  );
}

export default function BerlinScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const floor = planks('#6b4a30', 7, 22).clone();
    floor.repeat.set(1.6, 1.2);
    floor.needsUpdate = true;
    const plaster = mottled('#d9cdb4', 0.1, 5, 8).clone();
    plaster.repeat.set(1.5, 1.5);
    plaster.needsUpdate = true;
    const slope = planks('#a07a52', 10, 31).clone();
    slope.repeat.set(1, 2);
    slope.needsUpdate = true;
    const brick = bricks('#8c4a35', '#b9aa92', 10, 4).clone();
    brick.repeat.set(0.4, 0.4);
    brick.needsUpdate = true;
    const stove = tiles('#2f6b4a', '#2a6344', '#d8d2c0', 6).clone();
    stove.repeat.set(1, 2);
    stove.needsUpdate = true;
    return {
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.65 }),
      plaster: new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.95, side: THREE.DoubleSide }),
      slope: new THREE.MeshStandardMaterial({ map: slope, roughness: 0.8, side: THREE.DoubleSide }),
      brick: new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 }),
      beam: new THREE.MeshStandardMaterial({ map: planks('#4a3220', 3, 5), roughness: 0.8 }),
      stove: new THREE.MeshStandardMaterial({ map: stove, roughness: 0.25 }),
      wood: new THREE.MeshStandardMaterial({ map: planks('#5a3b24', 8, 9), roughness: 0.6 }),
      blanket: new THREE.MeshStandardMaterial({ map: weave('#7a6a52', 0.14, 30), roughness: 1 }),
      quilt: new THREE.MeshStandardMaterial({ map: weave('#9c3b2f', 0.12, 40), roughness: 0.95 }),
      linen: new THREE.MeshStandardMaterial({ map: weave('#e8e0cf', 0.06), roughness: 0.95 }),
      curtain: new THREE.MeshStandardMaterial({ map: weave('#1f1f24', 0.1, 50), roughness: 1, side: THREE.DoubleSide }),
      enamel: new THREE.MeshStandardMaterial({ color: '#ece6d6', roughness: 0.3 }),
      iron: new THREE.MeshStandardMaterial({ color: '#2a2724', roughness: 0.5, metalness: 0.5 }),
      glass: glassMaterial('#c9d4dc', 0.14),
      roof: new THREE.MeshStandardMaterial({ color: '#5e3328', roughness: 0.9, side: THREE.DoubleSide }),
    };
  }, []);

  const books = useMemo(() => {
    const r = rng(12);
    const colours = ['#6b2b25', '#2b3d5a', '#3e5a35', '#7a5a2a', '#4b3b5c', '#8a7a5a'];
    const out: { p: Vec3; s: Vec3; c: string }[] = [];
    for (let shelf = 0; shelf < 4; shelf++) {
      let z = -0.7;
      while (z < 0.7) {
        const w = 0.03 + r() * 0.04;
        const h = 0.18 + r() * 0.1;
        out.push({ p: [0, 0.35 + shelf * 0.38 + h / 2, z + w / 2], s: [0.2, h, w], c: colours[Math.floor(r() * colours.length)] });
        z += w + 0.005;
      }
    }
    return out;
  }, []);

  const pitch = Math.atan2(RIDGE - KNEE, D / 2);
  const slopeLen = Math.hypot(RIDGE - KNEE, D / 2);
  const gableEast = useMemo(() => gableShape({ x: 0, y: 1.0, w: 1.1, h: 1.3 }), []);
  const gableWest = useMemo(() => gableShape(), []);

  const newspaper = useMemo(
    () =>
      painted('berlin-map', 384, 288, (ctx, w, h) => {
        ctx.fillStyle = '#ddd2b6';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#5a4a32';
        ctx.lineWidth = 2;
        const r = rng(8);
        for (let i = 0; i < 26; i++) {
          ctx.beginPath();
          ctx.moveTo(r() * w, r() * h);
          ctx.lineTo(r() * w, r() * h);
          ctx.stroke();
        }
        ctx.strokeStyle = '#3d6a9a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.6);
        ctx.bezierCurveTo(w * 0.3, h * 0.4, w * 0.6, h * 0.8, w, h * 0.5);
        ctx.stroke();
        ctx.fillStyle = '#2a2016';
        ctx.font = 'bold 26px Georgia, serif';
        ctx.fillText('BERLIN', 20, 40);
      }),
    [],
  );

  return (
    <>
      <SkyDome top="#2b3656" horizon="#e88b5a" bottom="#3a3432" sunDir={[1, 0.06, 0.25]} sunColor="#ffb070" sunSize={1.8} glow={1.6} />
      <fog attach="fog" args={['#8a6a66', 40, 260]} />
      <hemisphereLight args={['#6a7aa6', '#3a2a22', 0.4]} />
      <Sun position={[30, 4, 8]} intensity={1.8} color="#ffa560" shadows={!lite} extent={10} />
      <Reflections color="#ffd2a0" intensity={0.3} />
      <Rooftops lite={lite} />

      {/* Floor, knee walls, gables and the two roof slopes */}
      <mesh rotation-x={-Math.PI / 2} material={m.floor} receiveShadow>
        <planeGeometry args={[W, D]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, KNEE / 2, s * (D / 2)]} rotation-y={s === 1 ? Math.PI : 0} material={m.plaster} receiveShadow>
          <planeGeometry args={[W, KNEE]} />
        </mesh>
      ))}
      <mesh geometry={gableEast} position={[W / 2, 0, 0]} rotation-y={-Math.PI / 2} material={m.brick} receiveShadow castShadow />
      <mesh geometry={gableWest} position={[-W / 2, 0, 0]} rotation-y={Math.PI / 2} material={m.brick} receiveShadow castShadow />
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[0, (KNEE + RIDGE) / 2, (s * D) / 4]}
          rotation-x={s * (pitch - Math.PI / 2)}
          material={m.slope}
          castShadow
          receiveShadow
        >
          <planeGeometry args={[W, slopeLen]} />
        </mesh>
      ))}
      {/* Rafters and the collar beam */}
      {Array.from({ length: 8 }, (_, i) => {
        const x = -W / 2 + 0.4 + i * ((W - 0.8) / 7);
        return (
          <group key={i} position={[x, 0, 0]}>
            {[-1, 1].map((s) => (
              <mesh
                key={s}
                position={[0, (KNEE + RIDGE) / 2 - 0.08, (s * D) / 4]}
                rotation-x={s * pitch}
                material={m.beam}
                castShadow
              >
                <boxGeometry args={[0.12, 0.16, slopeLen]} />
              </mesh>
            ))}
            {i % 2 === 1 && (
              <mesh position={[0, 2.5, 0]} material={m.beam} castShadow>
                <boxGeometry args={[0.12, 0.14, (D / 2) * ((RIDGE - 2.5) / (RIDGE - KNEE)) * 2]} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* Gable window and blackout curtain */}
      <group position={[W / 2 - 0.02, 1.0, 0]} rotation-y={-Math.PI / 2}>
        <mesh position={[0, 0.65, 0]} material={m.glass}>
          <planeGeometry args={[1.1, 1.3]} />
        </mesh>
        <Block size={[0.05, 1.3, 0.06]} position={[0, 0.65, 0]} material={m.wood} />
        <Block size={[1.1, 0.05, 0.06]} position={[0, 0.65, 0]} material={m.wood} />
        <Block size={[1.3, 0.06, 0.2]} position={[0, 0, 0.05]} material={m.wood} />
        <mesh position={[-0.45, 0.62, 0.12]} material={m.curtain} castShadow>
          <boxGeometry args={[0.5, 1.45, 0.04]} />
        </mesh>
        <Block size={[1.5, 0.03, 0.03]} position={[0, 1.38, 0.12]} material={m.iron} />
      </group>

      {/* Green tiled stove in the north-west corner */}
      <group position={[-W / 2 + 0.6, 0, -D / 2 + 0.75]}>
        <Block size={[0.9, 1.7, 0.75]} position={[0, 0.85, 0]} material={m.stove} />
        <Block size={[1.0, 0.1, 0.85]} position={[0, 1.75, 0]} material={m.stove} />
        <Block size={[0.7, 0.4, 0.6]} position={[0, 2.0, 0]} material={m.stove} />
        <Block size={[0.3, 0.25, 0.02]} position={[0, 0.5, 0.38]} material={m.iron} />
        <mesh position={[0, 0.5, 0.39]}>
          <planeGeometry args={[0.22, 0.14]} />
          <meshBasicMaterial color="#ff7a2a" toneMapped={false} />
        </mesh>
        <mesh position={[0, 2.9, -0.1]} material={m.iron}>
          <cylinderGeometry args={[0.07, 0.07, 1.4, 10]} />
        </mesh>
        <Lamp position={[0, 0.5, 0.7]} intensity={1.5} distance={3} bulb={0} color="#ff8a3a" />
      </group>

      {/* Table under the eaves with the wireless */}
      <group position={[0.6, 0, -D / 2 + 1.25]}>
        <Block size={[1.6, 0.05, 0.85]} position={[0, 0.76, 0]} material={m.wood} />
        {[
          [-0.72, -0.36],
          [0.72, -0.36],
          [-0.72, 0.36],
          [0.72, 0.36],
        ].map(([x, z]) => (
          <Block key={`${x}${z}`} size={[0.06, 0.74, 0.06]} position={[x, 0.37, z]} material={m.wood} />
        ))}
        <RoundedBox args={[0.42, 0.48, 0.24]} radius={0.05} position={[-0.3, 1.02, -0.15]} material={m.wood} castShadow />
        <mesh position={[-0.3, 1.1, -0.025]}>
          <circleGeometry args={[0.1, 24]} />
          <meshStandardMaterial color="#d7b56a" emissive="#ffb54a" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[-0.3, 0.9, -0.025]}>
          <planeGeometry args={[0.32, 0.12]} />
          <meshStandardMaterial map={weave('#6b5a3a', 0.3, 40)} />
        </mesh>
        <pointLight position={[-0.3, 1.1, 0.3]} color="#ffb54a" intensity={0.8} distance={2.5} />
        <Picture position={[0.35, 0.79, 0.05]} rotationY={0} w={0.5} h={0.38} map={newspaper} />
        <mesh position={[0.6, 0.86, 0.15]} material={m.enamel}>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 14]} />
        </mesh>
        {[-0.45, 0.45].map((x) => (
          <group key={x} position={[x, 0, 0.7]}>
            <Block size={[0.42, 0.04, 0.42]} position={[0, 0.46, 0]} material={m.wood} />
            <Block size={[0.42, 0.5, 0.04]} position={[0, 0.72, 0.2]} material={m.wood} />
            {[
              [-0.18, -0.18],
              [0.18, -0.18],
              [-0.18, 0.18],
              [0.18, 0.18],
            ].map(([a, b]) => (
              <Block key={`${a}${b}`} size={[0.04, 0.46, 0.04]} position={[a, 0.23, b]} material={m.wood} />
            ))}
          </group>
        ))}
        {/* Hanging lamp */}
        <mesh position={[0, 2.25, 0]} material={m.iron}>
          <cylinderGeometry args={[0.005, 0.005, 1.0, 4]} />
        </mesh>
        <mesh position={[0, 1.75, 0]} material={m.enamel}>
          <coneGeometry args={[0.2, 0.15, 20, 1, true]} />
        </mesh>
        <Lamp position={[0, 1.68, 0]} intensity={4} distance={6} color="#ffc27a" bulb={0.04} castShadow={!lite} />
      </group>

      {/* Bed and folded cots under the south slope */}
      <group position={[-1.2, 0, D / 2 - 1.05]}>
        <Block size={[2.0, 0.32, 1.1]} position={[0, 0.16, 0]} material={m.wood} />
        <RoundedBox args={[1.95, 0.2, 1.05]} radius={0.05} position={[0, 0.42, 0]} material={m.linen} castShadow receiveShadow />
        <RoundedBox args={[1.5, 0.08, 1.08]} radius={0.04} position={[0.22, 0.55, 0]} material={m.quilt} castShadow />
        <RoundedBox args={[0.5, 0.12, 0.35]} radius={0.05} position={[-0.72, 0.58, 0]} material={m.linen} />
      </group>
      {[0, 1].map((i) => (
        <Block key={i} size={[1.8, 0.1, 0.7]} position={[1.4, 0.05 + i * 0.11, D / 2 - 0.7]} material={m.blanket} />
      ))}
      {/* Bookshelf against the west gable */}
      <group position={[-W / 2 + 0.2, 0, 0.6]}>
        <Block size={[0.3, 1.9, 1.6]} position={[0, 0.95, 0]} material={m.wood} />
        {books.map((b, i) => (
          <mesh key={i} position={[0.06 + b.p[0], b.p[1], b.p[2]]}>
            <boxGeometry args={b.s} />
            <meshStandardMaterial color={b.c} roughness={0.8} />
          </mesh>
        ))}
      </group>
      {/* Enamel stove and sink of the attic kitchen */}
      <group position={[2.6, 0, D / 2 - 0.55]}>
        <Block size={[0.6, 0.85, 0.55]} position={[0, 0.425, 0]} material={m.enamel} />
        <Block size={[0.6, 0.02, 0.55]} position={[0, 0.86, 0]} material={m.iron} />
        <mesh position={[0.1, 0.95, 0]} material={m.iron}>
          <cylinderGeometry args={[0.1, 0.12, 0.16, 16]} />
        </mesh>
      </group>
    </>
  );
}
