import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { Drift, Fire, Reflections, Rocks, SkyDome, Sun, Terrain, Water, rng } from '../kit';
import { Block, Picture } from '../rooms';
import { mottled, planks, rug, weave, painted, terrainNoise } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Alexander's Campaign Tent, Persia, 330 BCE.
 * An open linen pavilion on a rise above a valley at golden hour: a map table,
 * a travelling cot under a red cloak, armour on its stand. Outside, the cook
 * fire, a stream, a dark horse grazing and the camp spread down the valley.
 */

const TW = 8;
const TD = 6;
const EAVE = 2.3;
const RIDGE = 3.6;

const valley = (x: number, z: number) => {
  // A broad valley running east-west below the tent, with mountains beyond.
  const dist = Math.hypot(x, z);
  const valleyFloor = -6 * THREE.MathUtils.smoothstep(z, 8, 60);
  const far = THREE.MathUtils.smoothstep(dist, 140, 420) * 120 * (0.55 + terrainNoise(x * 0.008, z * 0.008, 2));
  const rolling = terrainNoise(x * 0.03, z * 0.03, 9) * 1.2 * THREE.MathUtils.smoothstep(dist, 10, 40);
  return valleyFloor + far + rolling;
};

function Horse({ position, rotationY = 0 }: { position: Vec3; rotationY?: number }) {
  const coat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 0.7 }), []);
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position={[0, 1.35, 0]} rotation-z={Math.PI / 2} material={coat} castShadow>
        <capsuleGeometry args={[0.38, 1.2, 8, 16]} />
      </mesh>
      {/* Neck lowered to graze */}
      <mesh position={[0.95, 1.05, 0]} rotation-z={-0.9} material={coat} castShadow>
        <capsuleGeometry args={[0.18, 0.7, 6, 12]} />
      </mesh>
      <mesh position={[1.35, 0.55, 0]} rotation-z={-1.6} material={coat} castShadow>
        <capsuleGeometry args={[0.13, 0.4, 6, 10]} />
      </mesh>
      {[
        [-0.55, -0.2],
        [-0.55, 0.2],
        [0.55, -0.2],
        [0.55, 0.2],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.55, z]} material={coat} castShadow>
          <capsuleGeometry args={[0.07, 0.95, 4, 8]} />
        </mesh>
      ))}
      <mesh position={[-1.05, 1.05, 0]} rotation-z={0.5} material={coat}>
        <capsuleGeometry args={[0.06, 0.7, 4, 8]} />
      </mesh>
    </group>
  );
}

export default function AlexanderScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const canvas = weave('#e4d6b8', 0.1, 50).clone();
    canvas.repeat.set(4, 3);
    canvas.needsUpdate = true;
    return {
      canvas: new THREE.MeshStandardMaterial({ map: canvas, roughness: 0.95, side: THREE.DoubleSide }),
      valance: new THREE.MeshStandardMaterial({ map: weave('#8e2a22', 0.15, 40), roughness: 0.9, side: THREE.DoubleSide }),
      pole: new THREE.MeshStandardMaterial({ map: planks('#6a4a2c', 3, 14), roughness: 0.8 }),
      rug: new THREE.MeshStandardMaterial({ map: rug('#7c2b22', '#2a2a4a', '#d6a44a'), roughness: 1 }),
      rug2: new THREE.MeshStandardMaterial({ map: rug('#3a3a5a', '#8a2a22', '#e0c27a'), roughness: 1 }),
      wood: new THREE.MeshStandardMaterial({ map: planks('#7a5232', 6, 18), roughness: 0.7 }),
      cloak: new THREE.MeshStandardMaterial({ map: weave('#9e1f1f', 0.14, 30), roughness: 0.95 }),
      fleece: new THREE.MeshStandardMaterial({ map: weave('#d8ccb2', 0.2, 24), roughness: 1 }),
      bronze: new THREE.MeshStandardMaterial({ color: '#b07c3a', metalness: 0.85, roughness: 0.35 }),
      iron: new THREE.MeshStandardMaterial({ color: '#2c2a28', metalness: 0.5, roughness: 0.6 }),
      stone: new THREE.MeshStandardMaterial({ color: '#7a7064', roughness: 1 }),
      grass: mottled('#a88d56', 0.25, 7, 12),
      bread: new THREE.MeshStandardMaterial({ color: '#c58a4a', roughness: 0.8 }),
    };
  }, []);

  const campaignMap = useMemo(
    () =>
      painted('alexander-map', 512, 384, (ctx, w, h) => {
        ctx.fillStyle = '#e3d2a6';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#9cb6b2';
        ctx.beginPath();
        ctx.moveTo(0, 120);
        ctx.bezierCurveTo(80, 100, 120, 170, 60, 220);
        ctx.lineTo(0, 260);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(300, 330, 140, 40, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6b4a2a';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          ctx.beginPath();
          ctx.moveTo(150 + i * 28, 60 + (i % 3) * 15);
          ctx.lineTo(164 + i * 28, 40 + (i % 3) * 15);
          ctx.lineTo(178 + i * 28, 60 + (i % 3) * 15);
          ctx.stroke();
        }
        ctx.strokeStyle = '#a3241c';
        ctx.lineWidth = 5;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(40, 180);
        ctx.bezierCurveTo(160, 200, 260, 160, 440, 210);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#a3241c';
        ctx.beginPath();
        ctx.moveTo(452, 214);
        ctx.lineTo(426, 196);
        ctx.lineTo(428, 224);
        ctx.fill();
        ctx.fillStyle = '#3a2a18';
        ctx.font = 'italic 26px Georgia, serif';
        ctx.fillText('ΠΕΡΣΙΣ', 300, 150);
      }),
    [],
  );

  const slopeLen = Math.hypot(RIDGE - EAVE, TD / 2);
  const pitch = Math.atan2(RIDGE - EAVE, TD / 2);

  const camp = useMemo(() => {
    const r = rng(14);
    return Array.from({ length: 18 }, () => {
      const x = (r() - 0.5) * 160;
      const z = 50 + r() * 90;
      return { p: [x, valley(x, z), z] as Vec3, s: 2 + r() * 2, ry: r() * Math.PI };
    });
  }, []);

  return (
    <>
      <SkyDome top="#5a87c0" horizon="#f2c58f" bottom="#b08a5a" sunDir={[-0.7, 0.18, 0.5]} sunColor="#ffcf8a" sunSize={1.6} glow={1.4} />
      <fog attach="fog" args={['#e6c9a0', 60, 700]} />
      <hemisphereLight args={['#bcd2ec', '#8a6a42', 0.7]} />
      <Sun position={[-26, 9, 18]} intensity={3.4} color="#ffc98a" shadows={!lite} extent={14} />
      <Reflections color="#ffe8c8" intensity={0.4} />

      <Terrain height={valley} map={m.grass} color="#d1b37a" size={1100} segments={lite ? 110 : 190} repeat={140} />
      <Rocks count={lite ? 40 : 90} radius={70} minRadius={8} size={[0.15, 1.2]} color="#8b7b66" seed={2} ground={valley} />
      <Water size={[400, 7]} position={[0, -5.4, 62]} color="#5f8f96" roughness={0.1} repeat={20} speed={0.08} bump={0.04} />

      {/* Tent floor, rugs */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} material={m.rug} receiveShadow>
        <planeGeometry args={[5, 3.6]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[2.6, 0.025, -1.5]} rotation-z={0.2} material={m.rug2} receiveShadow>
        <planeGeometry args={[2.2, 1.6]} />
      </mesh>

      {/* Poles, ridge, two roof slopes and the back wall */}
      {[-TW / 2, 0, TW / 2].map((x) => (
        <group key={x}>
          <mesh position={[x, RIDGE / 2, 0]} material={m.pole} castShadow>
            <cylinderGeometry args={[0.06, 0.07, RIDGE, 10]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[x, EAVE / 2, (s * TD) / 2]} material={m.pole} castShadow>
              <cylinderGeometry args={[0.05, 0.06, EAVE, 10]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, RIDGE, 0]} rotation-z={Math.PI / 2} material={m.pole}>
        <cylinderGeometry args={[0.05, 0.05, TW + 0.4, 8]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, (EAVE + RIDGE) / 2, (s * TD) / 4]} rotation-x={s * (pitch - Math.PI / 2)} material={m.canvas} castShadow receiveShadow>
            <planeGeometry args={[TW + 0.6, slopeLen + 0.2]} />
          </mesh>
          <Drift amount={0.03} speed={0.8} phase={s}>
            <mesh position={[0, EAVE - 0.2, (s * (TD + 0.5)) / 2]} material={m.valance} castShadow>
              <planeGeometry args={[TW + 0.6, 0.45]} />
            </mesh>
          </Drift>
        </group>
      ))}
      <mesh position={[0, EAVE / 2, -TD / 2]} material={m.canvas} castShadow receiveShadow>
        <planeGeometry args={[TW, EAVE]} />
      </mesh>
      {/* Side curtains tied back */}
      {[-1, 1].map((s) => (
        <Drift key={s} amount={0.04} speed={0.6} phase={s * 2}>
          <mesh position={[(s * TW) / 2, 1.2, TD / 2 - 0.6]} rotation-y={Math.PI / 2} material={m.valance} castShadow>
            <planeGeometry args={[1.2, 2.3]} />
          </mesh>
        </Drift>
      ))}
      {/* Guy ropes */}
      {[-TW / 2, 0, TW / 2].map((x) =>
        [-1, 1].map((s) => {
          const start = new THREE.Vector3(x, EAVE, (s * TD) / 2);
          const end = new THREE.Vector3(x, 0, s * (TD / 2 + 2));
          const mid = start.clone().add(end).multiplyScalar(0.5);
          const len = start.distanceTo(end);
          return (
            <mesh key={`${x}${s}`} position={mid} rotation-x={-s * Math.atan2(2, EAVE)}>
              <cylinderGeometry args={[0.01, 0.01, len, 4]} />
              <meshStandardMaterial color="#cbb88f" />
            </mesh>
          );
        }),
      )}

      {/* Map table and stools */}
      <group position={[-0.6, 0, 0.3]}>
        <Block size={[2.0, 0.06, 1.1]} position={[0, 0.8, 0]} material={m.wood} />
        {[-0.8, 0.8].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.4, 0]} rotation-z={0.35} material={m.wood}>
              <boxGeometry args={[0.06, 0.85, 0.06]} />
            </mesh>
            <mesh position={[x, 0.4, 0]} rotation-z={-0.35} material={m.wood}>
              <boxGeometry args={[0.06, 0.85, 0.06]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.835, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1.5, 0.9]} />
          <meshStandardMaterial map={campaignMap} roughness={0.9} />
        </mesh>
        {[
          [-0.5, 0.2],
          [0.4, -0.25],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.88, z]} material={m.bronze}>
            <cylinderGeometry args={[0.04, 0.05, 0.1, 10]} />
          </mesh>
        ))}
        <mesh position={[0.7, 0.88, 0.3]} rotation-z={Math.PI / 2} material={m.bronze}>
          <cylinderGeometry args={[0.02, 0.02, 0.25, 6]} />
        </mesh>
        {[
          [-0.4, 0.95],
          [0.6, 0.95],
          [0.1, -0.95],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <Block size={[0.45, 0.05, 0.35]} position={[0, 0.48, 0]} material={m.fleece} />
            <mesh position={[0, 0.24, 0]} rotation-x={0.5} material={m.wood}>
              <boxGeometry args={[0.04, 0.55, 0.04]} />
            </mesh>
            <mesh position={[0, 0.24, 0]} rotation-x={-0.5} material={m.wood}>
              <boxGeometry args={[0.04, 0.55, 0.04]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Travelling cot with the red cloak, chest and armour */}
      <group position={[2.6, 0, -1.6]} rotation-y={0.2}>
        <Block size={[2.0, 0.08, 0.85]} position={[0, 0.45, 0]} material={m.wood} />
        {[-0.9, 0.9].map((x) => (
          <Block key={x} size={[0.06, 0.45, 0.85]} position={[x, 0.22, 0]} material={m.wood} />
        ))}
        <RoundedBox args={[1.95, 0.12, 0.82]} radius={0.05} position={[0, 0.54, 0]} material={m.fleece} castShadow receiveShadow />
        <RoundedBox args={[1.3, 0.06, 0.95]} radius={0.03} position={[0.3, 0.62, 0]} rotation-z={-0.04} material={m.cloak} castShadow />
      </group>
      <Block size={[0.9, 0.5, 0.5]} position={[3.2, 0.25, -2.6]} material={m.wood} />
      <group position={[-3.2, 0, -2.2]}>
        <mesh position={[0, 0.8, 0]} material={m.pole}>
          <cylinderGeometry args={[0.03, 0.03, 1.6, 6]} />
        </mesh>
        <mesh position={[0, 1.35, 0]} scale={[1, 1.1, 0.8]} material={m.bronze} castShadow>
          <cylinderGeometry args={[0.24, 0.28, 0.6, 16]} />
        </mesh>
        <mesh position={[0, 1.8, 0]} material={m.bronze} castShadow>
          <sphereGeometry args={[0.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
        </mesh>
        <mesh position={[0, 2.0, -0.02]} material={m.cloak}>
          <boxGeometry args={[0.04, 0.12, 0.3]} />
        </mesh>
        <mesh position={[0.45, 0.6, 0.1]} rotation={[0, -0.4, 0.15]} material={m.bronze} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.05, 32]} />
        </mesh>
        <mesh position={[-0.3, 1.1, 0.1]} rotation-z={0.15} material={m.iron}>
          <cylinderGeometry args={[0.012, 0.012, 2.2, 6]} />
        </mesh>
      </group>
      <Picture position={[1.0, 1.4, -TD / 2 + 0.02]} w={0.9} h={0.6} map={campaignMap} />

      {/* Cook fire outside the tent */}
      <group position={[-2.5, 0, 5.4]}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[Math.cos((i / 8) * Math.PI * 2) * 0.5, 0.1, Math.sin((i / 8) * Math.PI * 2) * 0.5]} material={m.stone} castShadow>
            <dodecahedronGeometry args={[0.16, 0]} />
          </mesh>
        ))}
        <Fire position={[0, 0.05, 0]} scale={1} light={10} />
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.4, 0.75, Math.sin(a) * 0.4]} rotation={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]} material={m.pole}>
              <cylinderGeometry args={[0.025, 0.025, 1.6, 6]} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.85, 0]} material={m.iron} castShadow>
          <sphereGeometry args={[0.24, 16, 12, 0, Math.PI * 2, Math.PI / 3, Math.PI / 1.6]} />
        </mesh>
        <mesh position={[1.0, 0.3, 0.3]} material={m.wood}>
          <boxGeometry args={[0.5, 0.06, 0.35]} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0.9 + i * 0.12, 0.38, 0.3]} scale={[1, 0.5, 1]} material={m.bread}>
            <sphereGeometry args={[0.08, 12, 8]} />
          </mesh>
        ))}
      </group>

      <Horse position={[6, valley(6, 22), 22]} rotationY={0.8} />
      {camp.map((t, i) => (
        <mesh key={i} position={[t.p[0], t.p[1] + t.s * 0.4, t.p[2]]} rotation-y={t.ry} scale={[t.s * 1.4, t.s, t.s]} material={m.canvas} castShadow>
          <coneGeometry args={[1, 1, 4]} />
        </mesh>
      ))}
    </>
  );
}
