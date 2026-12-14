import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Lamp, Reflections, SkyDome, glassMaterial, rng } from '../kit';
import { Block, Room } from '../rooms';
import { panels, planks, weave, painted, label } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Neo-Showa Capsule Pod, Parallel Tokyo, 2087 CE.
 * A teal retro-future living capsule high above Neo-Shinjuku. A wide window
 * looks out on rain and neon; a CRT, a green-phosphor terminal, a capsule
 * bed in the wall, and Pixel-chan asleep on the sofa.
 */

const W = 4.4;
const D = 4.8;
const H = 2.5;

function windowGrid(seed: number, lit: string) {
  return painted(`tokyo-windows-${seed}-${lit}`, 128, 256, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = '#0b0f16';
    ctx.fillRect(0, 0, w, h);
    for (let y = 4; y < h - 6; y += 10) {
      for (let x = 4; x < w - 6; x += 9) {
        if (r() < 0.42) {
          ctx.fillStyle = r() < 0.2 ? '#9fe8ff' : lit;
          ctx.globalAlpha = 0.5 + r() * 0.5;
          ctx.fillRect(x, y, 5, 6);
        }
      }
    }
    ctx.globalAlpha = 1;
  });
}

const SIGNS: [string, string, string][] = [
  ['ラーメン', '#ff3d7f', '#1a0010'],
  ['TIMEWARP', '#46e6ff', '#00121a'],
  ['喫茶', '#ffb13d', '#1a0d00'],
  ['ARCADE 89', '#b26bff', '#0e001a'],
  ['FAX 24H', '#5dff9e', '#001a0b'],
  ['雨', '#ff5d3d', '#1a0400'],
];

function City({ lite }: { lite: boolean }) {
  const buildings = useMemo(() => {
    const r = rng(42);
    const out: { p: Vec3; s: Vec3; tex: THREE.Texture }[] = [];
    const lits = ['#ffd27a', '#ffefc2', '#ff9d6e'];
    const count = lite ? 70 : 130;
    for (let i = 0; i < count; i++) {
      const dist = 25 + r() * 220;
      const a = -Math.PI / 2 + (r() - 0.5) * 2.6;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      const w = 8 + r() * 16;
      const d = 8 + r() * 16;
      const h = 20 + r() * (dist > 120 ? 140 : 90);
      const tex = windowGrid(i % 9, lits[i % 3]).clone();
      tex.repeat.set(Math.round(w / 6), Math.round(h / 12));
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
      out.push({ p: [x, h / 2 - 40, z], s: [w, h, d], tex });
    }
    return out;
  }, [lite]);
  const signs = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 14 }, (_, i) => {
      const [text, fg, bg] = SIGNS[i % SIGNS.length];
      const vertical = i % 3 === 0;
      const tex = label(`tokyo-sign-${i}`, vertical ? text.split('') : [text], {
        bg,
        fg,
        size: vertical ? 90 : 110,
        width: vertical ? 160 : 512,
        height: vertical ? 512 : 160,
        font: `800 ${vertical ? 90 : 110}px "Hiragino Sans", "Noto Sans JP", "Figtree", sans-serif`,
      });
      const dist = 14 + r() * 50;
      const x = (r() - 0.5) * 70;
      return { tex, vertical, color: fg, p: [x, -6 + r() * 16, -dist] as Vec3, s: vertical ? 1.2 + r() * 1.5 : 3 + r() * 3 };
    });
  }, []);
  return (
    <group>
      {buildings.map((b, i) => (
        <mesh key={i} position={b.p}>
          <boxGeometry args={b.s} />
          <meshBasicMaterial map={b.tex} toneMapped={false} />
        </mesh>
      ))}
      {signs.map((sg, i) => (
        <group key={i} position={sg.p}>
          <mesh>
            <planeGeometry args={sg.vertical ? [sg.s * 0.3125, sg.s] : [sg.s, sg.s * 0.3125]} />
            <meshBasicMaterial map={sg.tex} toneMapped={false} />
          </mesh>
          {i < 5 && <pointLight color={sg.color} intensity={30} distance={14} decay={2} position={[0, 0, 1]} />}
        </group>
      ))}
    </group>
  );
}

function Rain({ count = 900 }: { count?: number }) {
  const ref = useRef<THREE.LineSegments>(null);
  const geo = useMemo(() => {
    const r = rng(3);
    const pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = (r() - 0.5) * 30;
      const y = r() * 24 - 12;
      const z = -3 - r() * 22;
      pos.set([x, y, z, x + 0.03, y - 0.5, z], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count]);
  useFrame((_, dt) => {
    const attr = geo.attributes.position as THREE.BufferAttribute;
    const a = attr.array as Float32Array;
    const fall = dt * 14;
    for (let i = 0; i < a.length; i += 6) {
      a[i + 1] -= fall;
      a[i + 4] -= fall;
      if (a[i + 4] < -12) {
        a[i + 1] += 24;
        a[i + 4] += 24;
      }
    }
    attr.needsUpdate = true;
  });
  return (
    <lineSegments ref={ref} geometry={geo}>
      <lineBasicMaterial color="#9fc4d8" transparent opacity={0.35} />
    </lineSegments>
  );
}

function CrtScreen() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 96;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const tick = useRef(0);
  useFrame((_, dt) => {
    tick.current += dt;
    if (tick.current < 0.08) return;
    tick.current = 0;
    const c = tex.image as HTMLCanvasElement;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 60 + Math.random() * 150;
      img.data[i] = v * 0.75;
      img.data[i + 1] = v * 0.9;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('CH 3 · TIMELINE B', 6, 88);
    tex.needsUpdate = true;
  });
  return (
    <mesh position={[0, 0, 0.21]}>
      <planeGeometry args={[0.46, 0.34]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function Cat({ position, rotationY = 0 }: { position: Vec3; rotationY?: number }) {
  const body = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (body.current) body.current.scale.y = 0.62 + Math.sin(clock.elapsedTime * 1.6) * 0.02;
  });
  const fur = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8a25a', roughness: 0.95 }), []);
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh ref={body} scale={[1, 0.62, 0.8]} material={fur} castShadow>
        <sphereGeometry args={[0.2, 20, 14]} />
      </mesh>
      <mesh position={[0.2, 0.04, 0.05]} material={fur} castShadow>
        <sphereGeometry args={[0.1, 16, 12]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.22, 0.13, 0.05 + s * 0.05]} rotation-z={-0.2} material={fur}>
          <coneGeometry args={[0.035, 0.07, 4]} />
        </mesh>
      ))}
      <mesh position={[-0.12, -0.04, 0.17]} rotation={[0, 0.6, Math.PI / 2]} material={fur}>
        <capsuleGeometry args={[0.03, 0.28, 4, 8]} />
      </mesh>
    </group>
  );
}

export default function TokyoScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const wall = panels('#2f5b5a', '#1d3a3a', 3, 2).clone();
    wall.repeat.set(0.7, 0.6);
    wall.needsUpdate = true;
    const floor = planks('#4b3122', 8, 6).clone();
    floor.repeat.set(0.5, 0.5);
    floor.needsUpdate = true;
    const rugTex = painted('tokyo-rug', 512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#efe4c8';
      ctx.fillRect(0, 0, w, h);
      const r = rng(5);
      const colours = ['#d9573a', '#e8b23a', '#6b9b4a', '#3a7b9b', '#b3486b'];
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = colours[i % colours.length];
        ctx.beginPath();
        ctx.arc(40 + r() * (w - 80), 40 + r() * (h - 80), 20 + r() * 40, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    return {
      wall: new THREE.MeshStandardMaterial({ map: wall, roughness: 0.5, metalness: 0.15 }),
      outside: new THREE.MeshStandardMaterial({ color: '#4a5e66', roughness: 0.6, metalness: 0.3 }),
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.35 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#2b4c4c', roughness: 0.6 }),
      glass: glassMaterial('#9cc4d6', 0.14),
      frame: new THREE.MeshStandardMaterial({ color: '#cfd6d4', metalness: 0.6, roughness: 0.35 }),
      leather: new THREE.MeshStandardMaterial({ color: '#3b2418', roughness: 0.4 }),
      cream: new THREE.MeshStandardMaterial({ color: '#e7e0cf', roughness: 0.6 }),
      teak: new THREE.MeshStandardMaterial({ map: planks('#6a4329', 8, 2), roughness: 0.5 }),
      plastic: new THREE.MeshStandardMaterial({ color: '#d9d3c4', roughness: 0.4 }),
      dark: new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.35 }),
      rug: new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }),
      quilt: new THREE.MeshStandardMaterial({ map: weave('#d7c7a2', 0.12), roughness: 0.95 }),
      leaf: new THREE.MeshStandardMaterial({ color: '#3c6b3a', roughness: 0.8 }),
      phosphor: new THREE.MeshBasicMaterial({
        map: label('tokyo-terminal', ['> TEMPORAL MAIL: 3 NEW', '> HIGH SCORE: YUKI 2084', '> _'], {
          bg: '#04140a',
          fg: '#5dff8a',
          size: 34,
          width: 512,
          height: 384,
          font: '600 34px "Courier New", monospace',
        }),
        toneMapped: false,
      }),
    };
  }, []);

  return (
    <>
      <SkyDome top="#04060c" horizon="#1a2a3e" bottom="#05070b" glow={0} />
      <fog attach="fog" args={['#14202e', 8, 210]} />
      <hemisphereLight args={['#3c5a7a', '#1b1410', 0.35]} />
      <Reflections color="#8fd0ff" intensity={0.35} />
      <City lite={lite} />
      <Rain count={lite ? 500 : 1100} />

      <Room
        w={W}
        d={D}
        h={H}
        wall={m.wall}
        floor={m.floor}
        ceiling={m.ceiling}
        outside={m.outside}
        openings={[
          { wall: 'n', at: 0, y: 0.35, w: 3.4, h: 1.95 },
          { wall: 'w', at: 0.2, y: 0.6, w: 2.1, h: 1.1 },
        ]}
      />
      {/* Big window with mullions and a little balcony rail outside */}
      <mesh position={[0, 0.35 + 0.975, -D / 2 - 0.02]} material={m.glass}>
        <planeGeometry args={[3.4, 1.95]} />
      </mesh>
      {[-1.7, 0, 1.7].map((x) => (
        <Block key={x} size={[0.06, 1.95, 0.1]} position={[x, 0.35 + 0.975, -D / 2]} material={m.frame} />
      ))}
      <Block size={[3.5, 0.08, 0.14]} position={[0, 0.35, -D / 2]} material={m.frame} />
      <Block size={[3.5, 0.06, 0.1]} position={[0, 2.3, -D / 2]} material={m.frame} />
      <Block size={[4.2, 0.08, 1.0]} position={[0, -0.05, -D / 2 - 0.75]} material={m.outside} />
      <Block size={[4.2, 0.04, 0.04]} position={[0, 0.95, -D / 2 - 1.2]} material={m.frame} />
      {Array.from({ length: 11 }, (_, i) => (
        <Block key={i} size={[0.025, 1.0, 0.025]} position={[-2.1 + i * 0.42, 0.45, -D / 2 - 1.2]} material={m.frame} />
      ))}
      {/* Curtains */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.95, 1.3, -D / 2 + 0.12]} material={m.quilt} castShadow>
          <boxGeometry args={[0.35, 2.1, 0.06]} />
        </mesh>
      ))}

      {/* Ceiling light */}
      <mesh position={[0, H - 0.03, 0.2]} material={m.plastic}>
        <cylinderGeometry args={[0.35, 0.38, 0.06, 32]} />
      </mesh>
      <Lamp position={[0, H - 0.25, 0.2]} intensity={2.2} distance={5} bulb={0} color="#dff2ff" />

      {/* Sofa along the east wall with the cat */}
      <group position={[W / 2 - 0.5, 0, 0.3]} rotation-y={Math.PI / 2}>
        <RoundedBox args={[2.2, 0.4, 0.8]} radius={0.1} position={[0, 0.22, 0]} material={m.leather} castShadow receiveShadow />
        <RoundedBox args={[2.2, 0.55, 0.22]} radius={0.1} position={[0, 0.62, 0.32]} material={m.leather} castShadow />
        {[-1.05, 1.05].map((x) => (
          <RoundedBox key={x} args={[0.2, 0.55, 0.8]} radius={0.09} position={[x, 0.35, 0]} material={m.leather} castShadow />
        ))}
        <Cat position={[0.4, 0.55, 0]} rotationY={0.3} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0.2]} material={m.rug} receiveShadow>
        <circleGeometry args={[1.05, 48]} />
      </mesh>

      {/* CRT on a teak cabinet */}
      <group position={[-1.3, 0, -1.6]} rotation-y={0.5}>
        <Block size={[1.1, 0.5, 0.45]} position={[0, 0.25, 0]} material={m.teak} />
        <RoundedBox args={[0.62, 0.5, 0.45]} radius={0.05} position={[0, 0.76, 0]} material={m.plastic} castShadow />
        <group position={[0, 0.76, 0.02]}>
          <CrtScreen />
        </group>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.12, 1.2, -0.05]} rotation-z={s * 0.5} material={m.frame}>
            <cylinderGeometry args={[0.006, 0.006, 0.5, 4]} />
          </mesh>
        ))}
        <pointLight position={[0, 0.8, 0.5]} color="#a9c8ff" intensity={1.5} distance={3} />
      </group>

      {/* Desk with the green-phosphor terminal */}
      <group position={[W / 2 - 0.45, 0, -1.6]} rotation-y={-Math.PI / 2}>
        <Block size={[1.1, 0.04, 0.55]} position={[0, 0.72, 0]} material={m.teak} />
        <Block size={[0.04, 0.72, 0.5]} position={[-0.52, 0.36, 0]} material={m.teak} />
        <Block size={[0.04, 0.72, 0.5]} position={[0.52, 0.36, 0]} material={m.teak} />
        <RoundedBox args={[0.42, 0.36, 0.36]} radius={0.04} position={[0, 0.96, -0.05]} material={m.plastic} castShadow />
        <mesh position={[0, 0.97, 0.135]} material={m.phosphor}>
          <planeGeometry args={[0.32, 0.24]} />
        </mesh>
        <Block size={[0.4, 0.03, 0.16]} position={[0, 0.76, 0.18]} material={m.plastic} />
        <pointLight position={[0, 0.95, 0.4]} color="#5dff8a" intensity={0.6} distance={2} />
      </group>

      {/* Capsule bed set into the west wall */}
      <group position={[-W / 2 - 1.05, 0.6, 0.2]}>
        <Block size={[2.1, 0.02, 2.1]} position={[0, 0, 0]} material={m.plastic} />
        <Block size={[2.1, 1.1, 0.02]} position={[0, 0.55, -1.05]} material={m.plastic} />
        <Block size={[2.1, 1.1, 0.02]} position={[0, 0.55, 1.05]} material={m.plastic} />
        <Block size={[0.02, 1.1, 2.1]} position={[-1.05, 0.55, 0]} material={m.plastic} />
        <Block size={[2.1, 0.02, 2.1]} position={[0, 1.1, 0]} material={m.plastic} />
        <RoundedBox args={[1.9, 0.18, 1.9]} radius={0.06} position={[0, 0.1, 0]} material={m.quilt} castShadow receiveShadow />
        <RoundedBox args={[0.5, 0.12, 0.35]} radius={0.05} position={[-0.6, 0.24, -0.5]} material={m.cream} />
        <Lamp position={[-0.8, 0.85, 0.6]} intensity={1.2} distance={2.5} bulb={0.03} color="#ffb36b" />
        <mesh position={[-1.03, 0.6, 0]} rotation-y={Math.PI / 2}>
          <circleGeometry args={[0.3, 24]} />
          <meshBasicMaterial color="#1c3247" toneMapped={false} />
        </mesh>
      </group>

      {/* Floor lamp and a potted plant */}
      <group position={[-1.8, 0, 1.6]}>
        <mesh position={[0, 0.8, 0]} material={m.frame}>
          <cylinderGeometry args={[0.015, 0.015, 1.6, 6]} />
        </mesh>
        <mesh position={[0.15, 1.6, 0]} rotation-z={-0.6}>
          <coneGeometry args={[0.22, 0.25, 20, 1, true]} />
          <meshStandardMaterial color="#d9772e" side={THREE.DoubleSide} emissive="#ff8a3a" emissiveIntensity={0.4} />
        </mesh>
        <Lamp position={[0.18, 1.5, 0]} intensity={3} distance={4} bulb={0.03} color="#ff9a4a" />
      </group>
      <group position={[1.7, 0, -2.0]}>
        <mesh position={[0, 0.2, 0]} material={m.cream}>
          <cylinderGeometry args={[0.16, 0.12, 0.4, 16]} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.sin(i * 2.1) * 0.15, 0.55 + i * 0.09, Math.cos(i * 2.1) * 0.15]} rotation-z={Math.sin(i) * 0.6} material={m.leaf}>
            <sphereGeometry args={[0.14, 8, 6]} />
          </mesh>
        ))}
      </group>
      {/* Wall clocks */}
      {[-0.6, 0, 0.6].map((x, i) => (
        <group key={x} position={[x - 0.8, 1.85 + (i % 2) * 0.15, D / 2 - 0.02]} rotation-y={Math.PI}>
          <mesh rotation-x={Math.PI / 2} material={m.plastic}>
            <cylinderGeometry args={[0.15, 0.15, 0.03, 24]} />
          </mesh>
        </group>
      ))}
    </>
  );
}
