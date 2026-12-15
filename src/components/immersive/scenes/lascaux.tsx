import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox, Sparkles } from '@react-three/drei';
import { Fire, Reflections, SkyDome, Sun, Terrain, Water, rng } from '../kit';
import { mottled, rock, weave, painted, terrainNoise } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Cave Dwelling, Lascaux, 15,000 BCE.
 * A deep rock shelter above a river valley at early evening. Hide tents and
 * furs around the hearth, flint and bone tools on a flat stone. A passage at
 * the back opens into the painted chamber, lit by stone lamps.
 */

function domeGeometry(radius: number, phiStart: number, phiLength: number, seed: number, squash = 0.55) {
  const g = new THREE.SphereGeometry(radius, 48, 24, phiStart, phiLength, 0, Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    const n = terrainNoise(v.x * 0.25 + seed, v.z * 0.25 + v.y * 0.3, seed) * 1.6;
    const len = v.length();
    v.multiplyScalar((len + n) / Math.max(len, 0.0001));
    p.setXYZ(i, v.x, v.y * squash, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const valley = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  const near = THREE.MathUtils.smoothstep(r, 12, 26);
  // Slope down from the shelter to a river valley to the south, hills on the far side.
  const down = (z > 8 ? -Math.min(1, (z - 8) / 60) * 26 : 0) * near;
  const farHills = z > 120 ? Math.min(1, (z - 120) / 140) * 60 : 0;
  const sides = Math.abs(x) > 40 ? (Math.abs(x) - 40) * 0.5 : 0;
  return down + farHills + sides + terrainNoise(x * 0.03, z * 0.03, 4) * 3 * near - 0.02;
};

function paintingTexture() {
  return painted('lascaux-paintings', 2048, 512, (ctx, w, h) => {
    // Limestone base with mottling.
    const base = rock('#d9c3a0', '#a98c66', 31).image as HTMLCanvasElement;
    for (let x = 0; x < w; x += 512) ctx.drawImage(base, x, 0, 512, h);
    const animal = (x: number, y: number, s: number, colour: string, kind: 'aurochs' | 'horse' | 'stag', flip = false) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(flip ? -s : s, s);
      ctx.fillStyle = colour;
      ctx.strokeStyle = '#1e140c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 70, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(kind === 'horse' ? 78 : 70, -14, kind === 'horse' ? 22 : 18, 13, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 6;
      for (const lx of [-45, -30, 35, 50]) {
        ctx.beginPath();
        ctx.moveTo(lx, 20);
        ctx.lineTo(lx + 4, 60);
        ctx.stroke();
      }
      if (kind === 'aurochs') {
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(72, -24);
        ctx.quadraticCurveTo(90, -60, 60, -62);
        ctx.moveTo(66, -24);
        ctx.quadraticCurveTo(50, -60, 30, -50);
        ctx.stroke();
      }
      if (kind === 'stag') {
        ctx.lineWidth = 3;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(68, -24);
          ctx.lineTo(60 + k * 10, -70 - (k % 2) * 10);
          ctx.stroke();
        }
      }
      if (kind === 'horse') {
        ctx.fillStyle = '#1e140c';
        ctx.fillRect(40, -38, 30, 10);
      }
      ctx.restore();
    };
    ctx.globalAlpha = 0.88;
    animal(220, 200, 1.4, '#8a2f1c', 'aurochs');
    animal(560, 170, 1.0, '#c5873a', 'horse');
    animal(760, 240, 0.8, '#3a2216', 'stag', true);
    animal(1050, 190, 1.6, '#8a2f1c', 'aurochs', true);
    animal(1380, 220, 1.1, '#c5873a', 'horse');
    animal(1650, 180, 0.9, '#5a2a18', 'stag');
    animal(1880, 230, 1.2, '#c5873a', 'horse', true);
    // Hand stencils and dot signs.
    ctx.fillStyle = 'rgba(140,50,30,0.6)';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(300 + i * 90, 380 + Math.sin(i) * 20, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

export default function LascauxScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const shelterTex = rock('#b39a78', '#5e4a36', 17).clone();
    shelterTex.repeat.set(4, 2);
    shelterTex.needsUpdate = true;
    const floorTex = mottled('#7a6248', 0.25, 6, 23).clone();
    floorTex.repeat.set(6, 6);
    floorTex.needsUpdate = true;
    return {
      shelter: new THREE.MeshStandardMaterial({ map: shelterTex, roughness: 1, side: THREE.DoubleSide }),
      floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 1 }),
      paint: new THREE.MeshStandardMaterial({ map: paintingTexture(), roughness: 0.95, side: THREE.BackSide }),
      hide: new THREE.MeshStandardMaterial({ map: weave('#b98d5e', 0.18, 12), roughness: 1, side: THREE.DoubleSide }),
      fur: new THREE.MeshStandardMaterial({ map: weave('#6a5038', 0.35, 60), roughness: 1 }),
      furLight: new THREE.MeshStandardMaterial({ map: weave('#c9b292', 0.35, 60), roughness: 1 }),
      pole: new THREE.MeshStandardMaterial({ color: '#6a5136', roughness: 1 }),
      stone: new THREE.MeshStandardMaterial({ color: '#8a7a68', roughness: 1, flatShading: true }),
      bone: new THREE.MeshStandardMaterial({ color: '#e8dcc3', roughness: 0.7 }),
      flint: new THREE.MeshStandardMaterial({ color: '#3e3a3a', roughness: 0.4, flatShading: true }),
      ochre: new THREE.MeshStandardMaterial({ color: '#a8452a', roughness: 1 }),
      pine: new THREE.MeshStandardMaterial({ color: '#2e4a2e', roughness: 0.9 }),
      birch: new THREE.MeshStandardMaterial({ color: '#7a9a4a', roughness: 0.9 }),
      grass: mottled('#6f7f45', 0.3, 7, 29),
    };
  }, []);

  const shelter = useMemo(
    () => [
      domeGeometry(10, THREE.MathUtils.degToRad(130), THREE.MathUtils.degToRad(120), 1),
      domeGeometry(10, THREE.MathUtils.degToRad(-70), THREE.MathUtils.degToRad(120), 2),
    ],
    [],
  );
  const chamber = useMemo(() => {
    const g = new THREE.SphereGeometry(5, 48, 24, THREE.MathUtils.degToRad(110), THREE.MathUtils.degToRad(320), 0, Math.PI / 2);
    g.scale(1, 0.75, 1);
    return g;
  }, []);

  const trees = useMemo(() => {
    const r = rng(41);
    return Array.from({ length: lite ? 90 : 220 }, () => {
      const x = (r() - 0.5) * 360;
      const z = 30 + r() * 300;
      return { p: [x, valley(x, z), z] as Vec3, h: 6 + r() * 10, pine: r() < 0.6 };
    }).filter((t) => !(t.p[2] > 66 && t.p[2] < 84));
  }, [lite]);

  const tools: { p: Vec3; r: number; mat: 'bone' | 'flint'; s: Vec3 }[] = [
    { p: [-0.3, 0.42, 0], r: 0.3, mat: 'bone', s: [0.4, 0.03, 0.05] },
    { p: [0.1, 0.42, 0.15], r: -0.5, mat: 'bone', s: [0.3, 0.03, 0.04] },
    { p: [0.25, 0.43, -0.1], r: 1.1, mat: 'flint', s: [0.12, 0.04, 0.07] },
    { p: [-0.05, 0.43, -0.2], r: 0.2, mat: 'flint', s: [0.09, 0.03, 0.06] },
  ];

  return (
    <>
      <SkyDome top="#5a7fb0" horizon="#f0c89a" bottom="#5a6a4a" sunDir={[0.7, 0.12, 0.7]} sunColor="#ffc890" sunSize={1.5} glow={1.3} />
      <fog attach="fog" args={['#c9b9a0', 50, 520]} />
      <hemisphereLight args={['#bcd0e6', '#4a3a2a', 0.5]} />
      <Sun position={[30, 9, 30]} intensity={2.6} color="#ffc28a" shadows={!lite} extent={16} />
      <Reflections color="#ffd8a8" intensity={0.25} />

      <Terrain height={valley} map={m.grass} color="#8e9a62" size={900} segments={lite ? 110 : 180} repeat={120} position={[0, 0, 150]} />
      <Water size={[600, 14]} position={[0, -25.6, 75]} color="#4f7f86" roughness={0.1} repeat={30} speed={0.05} bump={0.04} />
      {trees.map((t, i) =>
        t.pine ? (
          <mesh key={i} position={[t.p[0], t.p[1] + t.h / 2, t.p[2]]} material={m.pine}>
            <coneGeometry args={[t.h * 0.22, t.h, 7]} />
          </mesh>
        ) : (
          <mesh key={i} position={[t.p[0], t.p[1] + t.h * 0.6, t.p[2]]} material={m.birch}>
            <sphereGeometry args={[t.h * 0.25, 8, 6]} />
          </mesh>
        ),
      )}

      {/* Shelter floor, overhang and the cliff above */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, -2]} material={m.floor} receiveShadow>
        <circleGeometry args={[14, 48]} />
      </mesh>
      {shelter.map((g, i) => (
        <mesh key={i} geometry={g} material={m.shelter} castShadow receiveShadow />
      ))}
      <mesh position={[0, 13, -8]} material={m.shelter} castShadow>
        <boxGeometry args={[60, 14, 24]} />
      </mesh>

      {/* Passage and the painted chamber */}
      <mesh position={[0, 1.3, -10.2]} rotation-x={Math.PI / 2} scale={[1, 1, 0.75]} material={m.shelter}>
        <cylinderGeometry args={[2.0, 2.3, 3.6, 24, 1, true]} />
      </mesh>
      <mesh position={[0, 0.005, -10.2]} rotation-x={-Math.PI / 2} material={m.floor}>
        <planeGeometry args={[4.2, 3.8]} />
      </mesh>
      <group position={[0, 0, -16.5]}>
        <mesh geometry={chamber} material={m.paint} receiveShadow />
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0]} material={m.floor} receiveShadow>
          <circleGeometry args={[5, 40]} />
        </mesh>
        <Water size={[2.4, 1.6]} position={[1.6, 0.06, -1.6]} color="#2f6a6a" roughness={0.03} repeat={2} speed={0.02} bump={0.02} />
        {/* Stone lamps */}
        {[
          [-2.6, 0.5],
          [2.4, 1.6],
          [0, -3.4],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 0.08, 0]} material={m.stone}>
              <cylinderGeometry args={[0.16, 0.12, 0.12, 10]} />
            </mesh>
            <Fire position={[0, 0.12, 0]} scale={0.3} light={6} />
          </group>
        ))}
        {/* Soft fill so the paintings read: the lamps alone leave the dome too dark. */}
        <pointLight position={[0, 1.9, 0]} intensity={9} distance={9} decay={1.4} color="#ffc98f" />
        <Sparkles count={25} scale={[8, 3, 8]} position={[0, 1.8, 0]} size={1.5} speed={0.1} color="#ffd8a0" opacity={0.4} />
      </group>

      {/* Hearth, furs and tools */}
      <group position={[0.5, 0, 0.5]}>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.75, 0.12, Math.sin(a) * 0.75]} rotation-y={a} material={m.stone} castShadow>
              <dodecahedronGeometry args={[0.2, 0]} />
            </mesh>
          );
        })}
        <Fire position={[0, 0.05, 0]} scale={1.3} light={14} />
        <Sparkles count={30} scale={[0.8, 3.5, 0.8]} position={[0, 2.0, 0]} size={2} speed={0.8} color="#ffb060" opacity={0.7} />
        {[
          [-2, 0.4, 0.6, m.fur],
          [1.6, -1.6, -0.4, m.furLight],
          [2.1, 1.3, 1.2, m.fur],
        ].map(([x, z, r, mat], i) => (
          <mesh key={i} position={[x as number, 0.04, z as number]} rotation={[-Math.PI / 2, 0, r as number]} material={mat as THREE.Material} receiveShadow>
            <circleGeometry args={[0.9, 10]} />
          </mesh>
        ))}
        <RoundedBox args={[1.4, 0.4, 0.9]} radius={0.15} position={[-2.6, 0.2, -1.8]} material={m.stone} castShadow />
        <group position={[-2.6, 0, -1.8]}>
          {tools.map((t, i) => (
            <mesh key={i} position={t.p} rotation-y={t.r} material={t.mat === 'bone' ? m.bone : m.flint} castShadow>
              <boxGeometry args={t.s} />
            </mesh>
          ))}
          <mesh position={[0.4, 0.45, 0.2]} material={m.ochre}>
            <sphereGeometry args={[0.07, 8, 6]} />
          </mesh>
        </group>
      </group>

      {/* Hide tents and a drying rack */}
      {[
        [-5.5, -3, 0.4],
        [5, -4, -0.5],
      ].map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={r}>
          <mesh position={[0, 1.4, 0]} material={m.hide} castShadow receiveShadow>
            <coneGeometry args={[1.8, 2.8, 9, 1, true]} />
          </mesh>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[Math.cos(k * 2.1) * 0.3, 1.6, Math.sin(k * 2.1) * 0.3]} rotation={[Math.sin(k * 2.1) * -0.6, 0, Math.cos(k * 2.1) * 0.6]} material={m.pole}>
              <cylinderGeometry args={[0.03, 0.04, 3.6, 6]} />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[2.5, 0, -6]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.2, 1.1, 0]} material={m.pole}>
            <cylinderGeometry args={[0.04, 0.05, 2.2, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 2.1, 0]} rotation-z={Math.PI / 2} material={m.pole}>
          <cylinderGeometry args={[0.03, 0.03, 2.6, 6]} />
        </mesh>
        {[-0.7, 0, 0.7].map((x) => (
          <mesh key={x} position={[x, 1.55, 0]} material={m.hide} castShadow>
            <planeGeometry args={[0.55, 1.0]} />
          </mesh>
        ))}
      </group>
    </>
  );
}
