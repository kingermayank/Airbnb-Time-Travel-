import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox, Sparkles } from '@react-three/drei';
import { Drift, Lamp, Reflections, SkyDome, Sun, Terrain, Water, hills, rng } from '../kit';
import { wallShape } from '../rooms';
import { marble, mottled, painted, rug, tiles, weave } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Shah Jahan's Marble Suite, Agra, 1650.
 * A marble courtyard with a lotus fountain, arcades on three sides, the suite's
 * pavilion to the north, and a terrace to the south over the Yamuna, where the
 * Taj Mahal is still wrapped in scaffolding.
 */

const COURT_W = 16;
const COURT_D = 14;
const ARC_H = 5.2;

function inlayTexture() {
  const base = marble('#f4f0e9', '#cfc6ba', 3).image as HTMLCanvasElement;
  return painted('agra-inlay', 512, 512, (ctx, w, h) => {
    ctx.drawImage(base, 0, 0, w, h);
    const flower = (x: number, y: number, r: number) => {
      const colours = ['#b8323a', '#2f6b4f', '#c98b2b', '#3a5a9b'];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.fillStyle = colours[i % 2 ? 0 : 3];
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.42, r * 0.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#d8a634';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2f6b4f';
      ctx.lineWidth = r * 0.09;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, y + r * 0.3);
        ctx.quadraticCurveTo(x + s * r * 0.9, y + r * 1.1, x + s * r * 1.3, y + r * 0.6);
        ctx.stroke();
      }
    };
    // Borders of vine scroll and rosettes.
    ctx.strokeStyle = '#8a6a3c';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, w - 60, h - 60);
    for (let i = 0; i < 4; i++) {
      flower(64 + i * 128, 64, 26);
      flower(64 + i * 128, h - 64, 26);
    }
    flower(w / 2, h / 2, 60);
  });
}

function latticeTexture() {
  return painted('agra-jali', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f2eee6';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    const n = 8;
    const s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const cx = x * s + s / 2;
        const cy = y * s + s / 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
          ctx.lineTo(cx + Math.cos(a) * s * 0.36, cy + Math.sin(a) * s * 0.36);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  });
}

/** An arcade: a thick marble wall with a row of arched openings. */
function Arcade({
  length,
  count,
  position,
  rotationY,
  material,
}: {
  length: number;
  count: number;
  position: Vec3;
  rotationY: number;
  material: THREE.Material;
}) {
  const geometry = useMemo(() => {
    const span = length / count;
    const holes = Array.from({ length: count }, (_, i) => ({
      u: -length / 2 + span * (i + 0.5),
      y: 0,
      w: span * 0.68,
      h: 3.9,
      arch: true,
    }));
    const g = new THREE.ExtrudeGeometry(wallShape(length, ARC_H, holes), { depth: 0.7, bevelEnabled: false, curveSegments: 16 });
    // World-scale UVs: one tile per metre and a half.
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 1.6);
    return g;
  }, [length, count]);
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
      {/* Cornice and a row of little merlons along the top */}
      <mesh position={[0, ARC_H + 0.1, 0.35]} material={material} castShadow>
        <boxGeometry args={[length + 0.4, 0.2, 1.1]} />
      </mesh>
      {Array.from({ length: Math.floor(length / 0.9) }, (_, i) => (
        <mesh key={i} position={[-length / 2 + 0.45 + i * 0.9, ARC_H + 0.45, 0.35]} material={material} castShadow>
          <coneGeometry args={[0.22, 0.5, 4]} />
        </mesh>
      ))}
    </group>
  );
}

function Chhatri({ position, material }: { position: Vec3; material: THREE.Material }) {
  return (
    <group position={position}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos((i * Math.PI) / 2 + Math.PI / 4) * 0.7, 0.8, Math.sin((i * Math.PI) / 2 + Math.PI / 4) * 0.7]} material={material} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 1.6, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 1.7, 0]} material={material} castShadow>
        <cylinderGeometry args={[1.15, 1.15, 0.18, 16]} />
      </mesh>
      <mesh position={[0, 1.8, 0]} material={material} castShadow>
        <sphereGeometry args={[0.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 2.7, 0]}>
        <coneGeometry args={[0.08, 0.5, 8]} />
        <meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function onionGeometry(radius: number, height: number) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    // Bulbous profile that swells past the drum and closes to a finial point.
    const r = radius * (Math.sin(Math.PI * Math.min(1, t * 1.25)) * 1.08 + (t < 0.2 ? 0.92 - t : 0)) * (1 - Math.pow(t, 3));
    pts.push(new THREE.Vector2(Math.max(r, 0.001), t * height));
  }
  return new THREE.LatheGeometry(pts, 48);
}

/** The Taj Mahal under construction across the river (far away, so kept simple). */
function TajUnderConstruction({ position }: { position: Vec3 }) {
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#efe8dd', roughness: 0.7 }), []);
  const brick = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b97a55', roughness: 0.9 }), []);
  const bamboo = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8b6b44', roughness: 1 }), []);
  const dome = useMemo(() => onionGeometry(15, 30), []);
  const scaffold = useMemo(() => {
    const out: { p: Vec3; s: Vec3 }[] = [];
    const r = 17.5;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      out.push({ p: [Math.cos(a) * r, 14, Math.sin(a) * r], s: [0.35, 28, 0.35] });
    }
    for (let k = 0; k < 7; k++) {
      for (let i = 0; i < 24; i++) {
        const a = ((i + 0.5) / 24) * Math.PI * 2;
        out.push({ p: [Math.cos(a) * r, 2 + k * 4, Math.sin(a) * r], s: [0.25, 0.25, 4.6] });
      }
    }
    return out;
  }, []);
  return (
    <group position={position}>
      <mesh position={[0, 3.5, 0]} material={stone} receiveShadow>
        <boxGeometry args={[90, 7, 90]} />
      </mesh>
      <mesh position={[0, 21, 0]} rotation-y={Math.PI / 8} material={stone} castShadow>
        <cylinderGeometry args={[30, 30, 28, 8]} />
      </mesh>
      {/* Great pishtaq arch on the river face */}
      <mesh position={[0, 21, -28.5]} material={new THREE.MeshStandardMaterial({ color: '#d7cfc2' })}>
        <planeGeometry args={[16, 22]} />
      </mesh>
      <mesh position={[0, 39, 0]} material={stone}>
        <cylinderGeometry args={[14, 14, 8, 32]} />
      </mesh>
      <mesh geometry={dome} position={[0, 43, 0]} material={stone} castShadow />
      <group position={[0, 43, 0]}>
        {scaffold.map((b, i) => (
          <mesh key={i} position={b.p} rotation-y={i >= 24 ? -(((i - 24) % 24) + 0.5) / 24 * Math.PI * 2 : 0} material={bamboo}>
            <boxGeometry args={b.s} />
          </mesh>
        ))}
      </group>
      {[
        [-40, -40, 44],
        [40, -40, 44],
        [-40, 40, 22],
        [40, 40, 14],
      ].map(([x, z, h], i) => (
        <group key={i} position={[x, 7, z]}>
          <mesh position={[0, h / 2, 0]} material={h > 30 ? stone : brick} castShadow>
            <cylinderGeometry args={[2.2, 2.8, h, 16]} />
          </mesh>
          {h > 30 && (
            <mesh position={[0, h + 1.8, 0]} material={stone}>
              <sphereGeometry args={[2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          )}
          {h <= 30 && (
            <mesh position={[0, h / 2 + 2, 0]} material={bamboo}>
              <cylinderGeometry args={[3.6, 3.6, h + 4, 8, 1, true]} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

const farBank = (() => {
  const h = hills(3, 0.01, 8);
  return (x: number, z: number) => (z > 200 ? -7.5 + h(x, z) * 0.5 : -14);
})();

export default function AgraScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const floor = tiles('#f4f0ea', '#ebe4d8', '#cbbfae', 8).clone();
    floor.repeat.set(4.6, 5.4);
    floor.needsUpdate = true;
    const inlay = inlayTexture().clone();
    inlay.wrapS = inlay.wrapT = THREE.RepeatWrapping;
    inlay.needsUpdate = true;
    const jali = latticeTexture().clone();
    jali.repeat.set(6, 1);
    jali.wrapS = jali.wrapT = THREE.RepeatWrapping;
    jali.needsUpdate = true;
    return {
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.25 }),
      marble: new THREE.MeshStandardMaterial({ map: inlay, roughness: 0.35 }),
      plain: new THREE.MeshStandardMaterial({ map: marble('#f3efe8', '#d2cabd', 5), roughness: 0.3 }),
      jali: new THREE.MeshStandardMaterial({ map: jali, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.4 }),
      silk: new THREE.MeshStandardMaterial({ map: weave('#8e1f2a', 0.12, 48), roughness: 0.7, side: THREE.DoubleSide }),
      gold: new THREE.MeshStandardMaterial({ color: '#caa04a', metalness: 0.85, roughness: 0.3 }),
      carpet: new THREE.MeshStandardMaterial({ map: rug('#7d1d22', '#1e2a4a', '#d4a64a'), roughness: 1 }),
      cushion: new THREE.MeshStandardMaterial({ map: weave('#b3473a', 0.12), roughness: 0.9 }),
      cushion2: new THREE.MeshStandardMaterial({ map: weave('#d3a44a', 0.12), roughness: 0.9 }),
      leaf: new THREE.MeshStandardMaterial({ color: '#3f6b33', roughness: 0.85 }),
      earth: mottled('#8a6a48', 0.2, 6, 3),
      water: '#7fb0b8',
    };
  }, []);

  const flowers = useMemo(() => {
    const r = rng(9);
    const colours = ['#f08a24', '#e9435f', '#f7c948', '#f5f1e8'];
    const out: { p: Vec3; c: string; s: number }[] = [];
    const beds: Vec3[] = [
      [-4.2, 0, -3],
      [4.2, 0, -3],
      [-4.2, 0, 3],
      [4.2, 0, 3],
    ];
    beds.forEach(([bx, , bz]) => {
      for (let i = 0; i < 26; i++) {
        out.push({ p: [bx + (r() - 0.5) * 2.4, 0.62 + r() * 0.25, bz + (r() - 0.5) * 1.1], c: colours[Math.floor(r() * colours.length)], s: 0.07 + r() * 0.06 });
      }
    });
    return out;
  }, []);

  const trees = useMemo(() => {
    const r = rng(4);
    return Array.from({ length: 50 }, () => [(r() - 0.5) * 500, -6, 205 + r() * 40, 3 + r() * 4] as [number, number, number, number]);
  }, []);

  return (
    <>
      <SkyDome top="#6f9ccc" horizon="#f6d2a6" bottom="#d9b48a" sunDir={[-0.75, 0.22, 0.35]} sunColor="#ffd9a0" sunSize={1.6} glow={1.3} />
      <fog attach="fog" args={['#ecd3b3', 80, 900]} />
      <hemisphereLight args={['#cfe0f4', '#b08a62', 0.75]} />
      <Sun position={[-30, 11, 14]} intensity={3.4} color="#ffcf91" shadows={!lite} extent={14} />
      <Reflections color="#fff1dc" intensity={0.5} />

      {/* Courtyard floor and the terrace beyond it */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 1.5]} material={m.floor} receiveShadow>
        <planeGeometry args={[COURT_W + 6, COURT_D + 12]} />
      </mesh>
      {/* Plinth face below the terrace */}
      <mesh position={[0, -7, 14.5]} material={m.plain} receiveShadow>
        <boxGeometry args={[60, 14, 0.5]} />
      </mesh>

      <Arcade length={COURT_W} count={5} position={[0, 0, -COURT_D / 2]} rotationY={0} material={m.marble} />
      <Arcade length={COURT_D} count={4} position={[-COURT_W / 2, 0, 0]} rotationY={Math.PI / 2} material={m.marble} />
      <Arcade length={COURT_D} count={4} position={[COURT_W / 2, 0, 0]} rotationY={-Math.PI / 2} material={m.marble} />
      {[
        [-COURT_W / 2 + 0.35, ARC_H + 0.2, -COURT_D / 2 + 0.35],
        [COURT_W / 2 - 0.35, ARC_H + 0.2, -COURT_D / 2 + 0.35],
        [-COURT_W / 2 + 0.35, ARC_H + 0.2, COURT_D / 2 - 0.35],
        [COURT_W / 2 - 0.35, ARC_H + 0.2, COURT_D / 2 - 0.35],
      ].map((p, i) => (
        <Chhatri key={i} position={p as Vec3} material={m.plain} />
      ))}

      {/* Pavilion behind the north arcade: back wall, ceiling, carpet, divan and cushions */}
      <group position={[0, 0, -COURT_D / 2 - 2.2]}>
        <mesh position={[0, ARC_H / 2, -2.2]} material={m.marble} receiveShadow>
          <boxGeometry args={[COURT_W, ARC_H, 0.3]} />
        </mesh>
        <mesh position={[0, ARC_H, 0]} rotation-x={Math.PI / 2} material={m.plain}>
          <planeGeometry args={[COURT_W, 4.6]} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} material={m.carpet} receiveShadow>
          <planeGeometry args={[7, 3.6]} />
        </mesh>
        <RoundedBox args={[4.2, 0.35, 1.2]} radius={0.08} position={[0, 0.18, -1.3]} material={m.cushion} castShadow receiveShadow />
        {[-1.6, -0.5, 0.6, 1.7].map((x, i) => (
          <RoundedBox key={x} args={[0.8, 0.55, 0.25]} radius={0.12} position={[x, 0.6, -1.8]} rotation-x={-0.25} material={i % 2 ? m.cushion2 : m.cushion} castShadow />
        ))}
        {[-2.6, 2.6].map((x) => (
          <mesh key={x} position={[x, 0.3, -1.1]} rotation-x={Math.PI / 2} material={m.cushion2} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 1.0, 16]} />
          </mesh>
        ))}
        {/* Brass tray with a hookah and fruit */}
        <mesh position={[0, 0.25, 0.3]} material={m.gold} castShadow>
          <cylinderGeometry args={[0.55, 0.5, 0.05, 32]} />
        </mesh>
        <mesh position={[0, 0.12, 0.3]} material={m.gold}>
          <cylinderGeometry args={[0.08, 0.2, 0.22, 12]} />
        </mesh>
        <mesh position={[0.2, 0.42, 0.3]} material={m.gold} castShadow>
          <sphereGeometry args={[0.14, 16, 12]} />
        </mesh>
        <mesh position={[0.2, 0.68, 0.3]} material={m.gold}>
          <cylinderGeometry args={[0.025, 0.04, 0.4, 8]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[-0.25 + (i % 2) * 0.1, 0.32, 0.25 + Math.floor(i / 2) * 0.1]} castShadow>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color={['#e05a2a', '#7c2a6b', '#e6b23a', '#4f8f2f'][i]} roughness={0.5} />
          </mesh>
        ))}
        <Lamp position={[-3.5, 1.8, -2.0]} intensity={4} distance={6} color="#ffbd6e" bulb={0.05} />
        <Lamp position={[3.5, 1.8, -2.0]} intensity={4} distance={6} color="#ffbd6e" bulb={0.05} />
      </group>

      {/* Silk curtains tied back in the central arches */}
      {[-1, 1].map((s) => (
        <Drift key={s} amount={0.02} speed={0.7} phase={s}>
          <mesh position={[s * 1.1, 2.3, -COURT_D / 2 + 0.05]} rotation-y={s * 0.15} material={m.silk} castShadow>
            <planeGeometry args={[0.55, 4.0, 1, 8]} />
          </mesh>
        </Drift>
      ))}

      {/* Corridors behind the east and west arcades */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (COURT_W / 2 + 2), 0, 0]}>
          <mesh position={[s * 1.4, ARC_H / 2, 0]} rotation-y={s === 1 ? -Math.PI / 2 : Math.PI / 2} material={m.marble} receiveShadow>
            <planeGeometry args={[COURT_D, ARC_H]} />
          </mesh>
          <mesh position={[0, ARC_H, 0]} rotation-x={Math.PI / 2} material={m.plain}>
            <planeGeometry args={[3, COURT_D]} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]} material={m.floor} receiveShadow>
            <planeGeometry args={[3, COURT_D]} />
          </mesh>
          <Lamp position={[s * 1.2, 2.2, -3]} intensity={2.5} distance={5} color="#ffb766" bulb={0.04} />
          <Lamp position={[s * 1.2, 2.2, 3]} intensity={2.5} distance={5} color="#ffb766" bulb={0.04} />
        </group>
      ))}

      {/* Lotus fountain */}
      <group>
        <mesh position={[0, 0.25, 0]} rotation-y={Math.PI / 8} material={m.plain} castShadow receiveShadow>
          <cylinderGeometry args={[2.3, 2.4, 0.5, 8, 1, true]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, Math.PI / 8]} material={m.plain}>
          <torusGeometry args={[2.32, 0.1, 6, 8]} />
        </mesh>
        <Water round size={[4.3, 4.3]} position={[0, 0.38, 0]} color={m.water} roughness={0.05} repeat={3} speed={0.05} bump={0.03} />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35]} rotation={[0, -a, 0.9]} scale={[0.5, 0.12, 0.22]} material={m.plain} castShadow>
              <sphereGeometry args={[0.6, 12, 8]} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.6, 0]} material={m.plain}>
          <cylinderGeometry args={[0.18, 0.3, 0.5, 12]} />
        </mesh>
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[0.03, 0.06, 1.5, 8]} />
          <meshStandardMaterial color="#dff1f5" transparent opacity={0.45} roughness={0.05} />
        </mesh>
        <Sparkles count={30} scale={[0.6, 1.8, 0.6]} position={[0, 1.4, 0]} size={2} speed={0.8} color="#ffffff" opacity={0.7} />
      </group>

      {/* Flower beds */}
      {[
        [-4.2, -3],
        [4.2, -3],
        [-4.2, 3],
        [4.2, 3],
      ].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <mesh position={[x, 0.28, z]} material={m.plain} castShadow receiveShadow>
            <boxGeometry args={[2.8, 0.56, 1.5]} />
          </mesh>
          <mesh position={[x, 0.57, z]} material={m.leaf}>
            <boxGeometry args={[2.6, 0.04, 1.3]} />
          </mesh>
        </group>
      ))}
      {flowers.map((f, i) => (
        <mesh key={i} position={f.p}>
          <sphereGeometry args={[f.s, 8, 6]} />
          <meshStandardMaterial color={f.c} roughness={0.7} />
        </mesh>
      ))}

      {/* Terrace balustrade: marble posts and lattice screens */}
      <group position={[0, 0, 10.5]}>
        <mesh position={[0, 0.5, 0]} material={m.jali}>
          <planeGeometry args={[COURT_W + 6, 1]} />
        </mesh>
        <mesh position={[0, 1.05, 0]} material={m.plain} castShadow>
          <boxGeometry args={[COURT_W + 6, 0.1, 0.3]} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[-(COURT_W + 6) / 2 + i * ((COURT_W + 6) / 11), 0.55, 0]} material={m.plain} castShadow>
            <boxGeometry args={[0.18, 1.1, 0.18]} />
          </mesh>
        ))}
        <mesh rotation-x={-Math.PI / 2} position={[-5, 0.01, -1.6]} material={m.carpet}>
          <planeGeometry args={[3, 2]} />
        </mesh>
        {[-6, -4].map((x) => (
          <RoundedBox key={x} args={[1, 0.3, 0.7]} radius={0.1} position={[x, 0.15, -1.6]} material={m.cushion} castShadow />
        ))}
      </group>

      {/* River, far bank, garden trees and the Taj */}
      <Water size={[1400, 220]} position={[0, -8, 120]} color="#6e8f8a" roughness={0.18} repeat={60} speed={0.01} bump={0.05} />
      <Terrain height={farBank} map={m.earth} color="#a9956f" size={1400} segments={lite ? 70 : 120} repeat={120} position={[0, 0, 500]} />
      {trees.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y + s, z]} material={m.leaf}>
          <sphereGeometry args={[s, 10, 8]} />
        </mesh>
      ))}
      <TajUnderConstruction position={[-60, -7.5, 330]} />
    </>
  );
}
