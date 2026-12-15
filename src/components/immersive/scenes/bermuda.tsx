import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Lamp, Reflections, SkyDome, Water, glassMaterial, rng } from '../kit';
import { Block, Room } from '../rooms';
import { panels, planks, weave, painted, label } from '../textures';
import type { SceneProps, Vec3 } from '../types';

/*
 * Research Platform, Bermuda Triangle, 1953 (?).
 * The radio room of a steel research station at dusk, with a squall coming
 * in. Portholes, a lit radio desk and the logbook, crew bunks and the sample
 * bench. Outside, a wet deck, a crane and a dark heaving sea.
 */

const W = 6;
const D = 4.4;
const H = 2.5;
const DECK = 10; // platform height above the sea

function Lightning() {
  const light = useRef<THREE.DirectionalLight>(null);
  const next = useRef(3);
  const flash = useRef(0);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (t > next.current) {
      flash.current = 1;
      next.current = t + 5 + Math.random() * 9;
    }
    flash.current = Math.max(0, flash.current - dt * 4);
    const flicker = flash.current > 0.5 ? (Math.sin(t * 90) > 0 ? 1 : 0.3) : flash.current;
    if (light.current) light.current.intensity = flicker * 6;
  });
  return <directionalLight ref={light} position={[-60, 80, -120]} color="#cfe0ff" intensity={0} />;
}

function Rain({ count }: { count: number }) {
  const geo = useMemo(() => {
    const r = rng(11);
    const pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = (r() - 0.5) * 40;
      const y = r() * 30 - 5;
      const z = (r() - 0.5) * 40;
      pos.set([x, y, z, x + 0.15, y - 0.7, z], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count]);
  useFrame((_, dt) => {
    const attr = geo.attributes.position as THREE.BufferAttribute;
    const a = attr.array as Float32Array;
    const fall = dt * 18;
    for (let i = 0; i < a.length; i += 6) {
      a[i + 1] -= fall;
      a[i + 4] -= fall;
      a[i] += fall * 0.2;
      a[i + 3] += fall * 0.2;
      if (a[i + 4] < -5) {
        a[i + 1] += 30;
        a[i + 4] += 30;
        a[i] -= 6;
        a[i + 3] -= 6;
      }
    }
    attr.needsUpdate = true;
  });
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#9fb2c4" transparent opacity={0.4} />
    </lineSegments>
  );
}

function Swell() {
  const ref = useRef<THREE.Mesh>(null);
  const base = useMemo(() => {
    const g = new THREE.PlaneGeometry(1600, 1600, 120, 120);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const rest = useMemo(() => (base.attributes.position.array as Float32Array).slice(), [base]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = base.attributes.position as THREE.BufferAttribute;
    const a = p.array as Float32Array;
    for (let i = 0; i < a.length; i += 3) {
      const x = rest[i];
      const z = rest[i + 2];
      a[i + 1] = Math.sin(x * 0.03 + t * 0.9) * 1.1 + Math.sin(z * 0.045 - t * 0.7) * 0.9 + Math.sin((x + z) * 0.08 + t * 1.6) * 0.35;
    }
    p.needsUpdate = true;
    base.computeVertexNormals();
  });
  return (
    <mesh ref={ref} geometry={base}>
      <meshStandardMaterial color="#1b2d36" roughness={0.25} metalness={0.2} />
    </mesh>
  );
}

export default function BermudaScene({ lite }: SceneProps) {
  const m = useMemo(() => {
    const wall = panels('#7f9188', '#5a6a63', 3, 2).clone();
    wall.repeat.set(0.6, 0.5);
    wall.needsUpdate = true;
    const deck = planks('#56524a', 14, 7).clone();
    deck.repeat.set(0.3, 0.3);
    deck.needsUpdate = true;
    return {
      wall: new THREE.MeshStandardMaterial({ map: wall, roughness: 0.5, metalness: 0.35 }),
      outside: new THREE.MeshStandardMaterial({ color: '#d7d2c6', roughness: 0.55, metalness: 0.3 }),
      floor: new THREE.MeshStandardMaterial({ color: '#3d4a45', roughness: 0.6 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#c9cdc4', roughness: 0.7 }),
      deck: new THREE.MeshStandardMaterial({ map: deck, roughness: 0.15, metalness: 0.3 }),
      steel: new THREE.MeshStandardMaterial({ color: '#9aa39c', metalness: 0.7, roughness: 0.35 }),
      rust: new THREE.MeshStandardMaterial({ color: '#8a4a2a', roughness: 0.8, metalness: 0.3 }),
      paint: new THREE.MeshStandardMaterial({ color: '#c9502e', roughness: 0.5, metalness: 0.2 }),
      radio: new THREE.MeshStandardMaterial({ color: '#3c4a44', roughness: 0.4, metalness: 0.5 }),
      bakelite: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.3 }),
      wool: new THREE.MeshStandardMaterial({ map: weave('#5a5f6a', 0.15, 30), roughness: 1 }),
      sheet: new THREE.MeshStandardMaterial({ map: weave('#e6e2d6', 0.05), roughness: 0.95 }),
      glass: glassMaterial('#a9c0c6', 0.18),
      jar: new THREE.MeshPhysicalMaterial({ color: '#cfe8e2', transparent: true, opacity: 0.45, roughness: 0.05 }),
      sample: new THREE.MeshStandardMaterial({ color: '#2f8a7a', transparent: true, opacity: 0.8, roughness: 0.1 }),
      dial: new THREE.MeshBasicMaterial({ color: '#ffb84a', toneMapped: false }),
    };
  }, []);

  const logbook = useMemo(
    () =>
      painted('bermuda-log', 512, 360, (ctx, w, h) => {
        ctx.fillStyle = '#efe6cc';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#9ab0c8';
        for (let y = 40; y < h; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        ctx.fillStyle = '#20304a';
        ctx.font = 'italic 20px Georgia, serif';
        const lines = ['18:40  Wind NE 30 kt, barometer falling', '19:05  Compass spinning again', '19:12  Signal on 500 kc, no call sign', '19:20  ...see entry dated tomorrow'];
        lines.forEach((l, i) => ctx.fillText(l, 16, 62 + i * 44));
      }),
    [],
  );
  const chart = useMemo(
    () =>
      painted('bermuda-chart', 512, 384, (ctx, w, h) => {
        ctx.fillStyle = '#dfe6d6';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#7a9aaa';
        ctx.lineWidth = 1;
        for (let i = 0; i < 12; i++) {
          ctx.beginPath();
          ctx.arc(w * 0.55, h * 0.5, 20 + i * 22, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.strokeStyle = '#b3261e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(90, 300);
        ctx.lineTo(420, 260);
        ctx.lineTo(260, 60);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = '#2a3a4a';
        ctx.font = 'bold 18px "Courier New", monospace';
        ctx.fillText('MIAMI', 60, 320);
        ctx.fillText('SAN JUAN', 380, 290);
        ctx.fillText('BERMUDA', 220, 45);
      }),
    [],
  );
  const warning = useMemo(
    () => label('bermuda-sign', ['STATION 7', 'KEEP LOGBOOK DRY'], { bg: '#e9e3cf', fg: '#2a2a2a', size: 40, width: 512, height: 200 }),
    [],
  );

  const portholes = [-1.8, 0, 1.8];

  return (
    <>
      <SkyDome top="#1a2330" horizon="#5d6670" bottom="#11181d" sunDir={[1, 0.02, -0.2]} sunColor="#ff9a5a" sunSize={2} glow={0.8} />
      <fog attach="fog" args={['#3c4650', 25, 380]} />
      <hemisphereLight args={['#6a7888', '#1d2328', 0.45]} />
      <directionalLight position={[40, 6, -8]} color="#ff9e6a" intensity={0.8} />
      <Lightning />
      <Reflections color="#c9d6e2" intensity={0.3} />
      <Swell />
      <Rain count={lite ? 600 : 1400} />

      {/* Platform legs and the main deck */}
      {[
        [-9, -8],
        [9, -8],
        [-9, 10],
        [9, 10],
      ].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <mesh position={[x, -DECK / 2 + 1, z]} material={m.rust} castShadow>
            <cylinderGeometry args={[0.9, 1.1, DECK + 6, 16]} />
          </mesh>
          <mesh position={[x * 0.5, -4, z]} rotation-z={Math.sign(x) * 0.7} material={m.rust}>
            <cylinderGeometry args={[0.2, 0.2, 14, 8]} />
          </mesh>
        </group>
      ))}
      <group position={[0, DECK, 0]}>
        <Block size={[22, 0.5, 22]} position={[0, -0.27, 1]} material={m.steel} />
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 1]} material={m.deck} receiveShadow>
          <planeGeometry args={[22, 22]} />
        </mesh>

        {/* The radio room / cabin */}
        <Room
          w={W}
          d={D}
          h={H}
          wall={m.wall}
          floor={m.floor}
          ceiling={m.ceiling}
          outside={m.outside}
          thickness={0.12}
          openings={[
            ...portholes.map((x) => ({ wall: 's' as const, at: x, y: 1.05, w: 0.6, h: 0.6, round: true })),
            { wall: 'n', at: 1.4, y: 1.05, w: 0.6, h: 0.6, round: true },
            { wall: 'e', at: 0.6, y: 0, w: 0.8, h: 2.0 },
          ]}
        />
        {portholes.map((x) => (
          <group key={x} position={[x, 1.35, D / 2]}>
            <mesh material={m.steel}>
              <torusGeometry args={[0.31, 0.05, 8, 28]} />
            </mesh>
            <mesh material={m.glass}>
              <circleGeometry args={[0.3, 24]} />
            </mesh>
          </group>
        ))}
        <mesh position={[1.4, 1.35, -D / 2]} material={m.steel}>
          <torusGeometry args={[0.31, 0.05, 8, 28]} />
        </mesh>
        <mesh position={[0, H - 0.02, 0]} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.18, 20]} />
          <meshBasicMaterial color="#fff2d2" toneMapped={false} />
        </mesh>
        <Lamp position={[0, H - 0.25, 0]} intensity={3} distance={6} bulb={0} color="#ffe2b0" />

        {/* Radio desk under the porthole */}
        <group position={[-0.4, 0, D / 2 - 0.4]}>
          <Block size={[2.4, 0.05, 0.7]} position={[0, 0.76, 0]} material={m.steel} />
          <Block size={[0.6, 0.74, 0.65]} position={[-0.9, 0.37, 0]} material={m.radio} />
          <Block size={[1.4, 0.55, 0.4]} position={[0.3, 1.06, 0.1]} material={m.radio} />
          {[-0.2, 0.15, 0.5, 0.8].map((x) => (
            <mesh key={x} position={[x, 1.0, -0.11]} rotation-x={Math.PI / 2} material={m.bakelite}>
              <cylinderGeometry args={[0.05, 0.05, 0.03, 16]} />
            </mesh>
          ))}
          <mesh position={[0.3, 1.2, -0.105]} rotation-y={Math.PI} material={m.dial}>
            <planeGeometry args={[0.9, 0.1]} />
          </mesh>
          {[0.0, 0.55].map((x) => (
            <mesh key={x} position={[x, 1.24, -0.105]} rotation-y={Math.PI} material={m.dial}>
              <circleGeometry args={[0.05, 16]} />
            </mesh>
          ))}
          <pointLight position={[0.3, 1.2, -0.5]} color="#ffb84a" intensity={1.2} distance={3} />
          <mesh position={[-0.35, 0.79, -0.1]} rotation-x={-Math.PI / 2} rotation-z={0.15 + Math.PI}>
            <planeGeometry args={[0.5, 0.35]} />
            <meshStandardMaterial map={logbook} roughness={0.9} />
          </mesh>
          <mesh position={[-0.05, 0.8, -0.05]} rotation-z={Math.PI / 2} material={m.bakelite}>
            <cylinderGeometry args={[0.008, 0.008, 0.14, 6]} />
          </mesh>
          {/* Headphones and a mug */}
          <mesh position={[0.9, 0.83, -0.15]} rotation-x={Math.PI / 2} material={m.bakelite}>
            <torusGeometry args={[0.1, 0.012, 6, 16, Math.PI]} />
          </mesh>
          <mesh position={[-0.75, 0.83, -0.15]} material={m.paint}>
            <cylinderGeometry args={[0.045, 0.04, 0.1, 14]} />
          </mesh>
          <group position={[0, 0, -0.75]}>
            <Block size={[0.45, 0.05, 0.42]} position={[0, 0.48, 0]} material={m.radio} />
            <mesh position={[0, 0.24, 0]} material={m.steel}>
              <cylinderGeometry args={[0.03, 0.2, 0.48, 10]} />
            </mesh>
          </group>
        </group>
        <mesh position={[-1.6, 1.6, -D / 2 + 0.02]}>
          <planeGeometry args={[1.1, 0.82]} />
          <meshStandardMaterial map={chart} roughness={0.9} />
        </mesh>

        {/* Bunks on the west wall */}
        <group position={[-W / 2 + 0.5, 0, -0.3]}>
          {[0.35, 1.45].map((y) => (
            <group key={y}>
              <Block size={[0.85, 0.12, 1.95]} position={[0, y, 0]} material={m.steel} />
              <RoundedBox args={[0.8, 0.14, 1.9]} radius={0.04} position={[0, y + 0.12, 0]} material={m.wool} castShadow receiveShadow />
              <RoundedBox args={[0.6, 0.1, 0.32]} radius={0.04} position={[0, y + 0.22, -0.75]} material={m.sheet} />
            </group>
          ))}
          {[-0.95, 0.95].map((z) => (
            <Block key={z} size={[0.05, 2.0, 0.05]} position={[0.42, 1.0, z]} material={m.steel} />
          ))}
        </group>

        {/* Sample bench with microscope and jars on the north wall */}
        <group position={[1.3, 0, -D / 2 + 0.35]}>
          <Block size={[2.2, 0.05, 0.6]} position={[0, 0.9, 0]} material={m.steel} />
          <Block size={[2.2, 0.85, 0.55]} position={[0, 0.43, 0]} material={m.radio} />
          <group position={[-0.5, 0.92, 0]}>
            <Block size={[0.22, 0.04, 0.2]} position={[0, 0.02, 0]} material={m.bakelite} />
            <mesh position={[0, 0.18, -0.06]} rotation-x={0.3} material={m.bakelite}>
              <cylinderGeometry args={[0.025, 0.035, 0.3, 10]} />
            </mesh>
            <mesh position={[0, 0.3, 0.02]} rotation-x={-0.5} material={m.steel}>
              <cylinderGeometry args={[0.018, 0.018, 0.18, 8]} />
            </mesh>
          </group>
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i} position={[0.1 + i * 0.16, 0.92, 0.05 * (i % 2)]}>
              <mesh position={[0, 0.09, 0]} material={m.jar}>
                <cylinderGeometry args={[0.055, 0.055, 0.18, 14]} />
              </mesh>
              <mesh position={[0, 0.06, 0]} material={m.sample}>
                <cylinderGeometry args={[0.05, 0.05, 0.11, 14]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* On deck: railing, crane, a lifebuoy and a sign */}
        {Array.from({ length: 23 }, (_, i) => (
          <Block key={i} size={[0.06, 1.1, 0.06]} position={[-11 + i, 0.55, 11.8]} material={m.paint} />
        ))}
        {[0.5, 1.05].map((y) => (
          <Block key={y} size={[22, 0.05, 0.05]} position={[0, y, 11.8]} material={m.paint} />
        ))}
        {Array.from({ length: 21 }, (_, i) => (
          <Block key={`e${i}`} size={[0.06, 1.1, 0.06]} position={[10.8, 0.55, -9 + i]} material={m.paint} />
        ))}
        <Block size={[0.05, 0.05, 21]} position={[10.8, 1.05, 1.5]} material={m.paint} />
        <group position={[6, 0, 6]}>
          <mesh position={[0, 2, 0]} material={m.paint} castShadow>
            <cylinderGeometry args={[0.35, 0.45, 4, 12]} />
          </mesh>
          <mesh position={[2.6, 5.2, 0]} rotation-z={-1.0} material={m.paint} castShadow>
            <boxGeometry args={[0.3, 7, 0.3]} />
          </mesh>
          <mesh position={[5.4, 3.4, 0]} material={m.steel}>
            <cylinderGeometry args={[0.015, 0.015, 3.4, 4]} />
          </mesh>
          <mesh position={[5.4, 1.6, 0]} material={m.rust}>
            <boxGeometry args={[0.5, 0.4, 0.5]} />
          </mesh>
        </group>
        <mesh position={[W / 2 + 0.07, 1.4, -1.2]} rotation-y={Math.PI / 2} material={m.paint}>
          <torusGeometry args={[0.3, 0.08, 10, 24]} />
        </mesh>
        <mesh position={[2, 1.9, D / 2 + 0.14]}>
          <planeGeometry args={[0.9, 0.35]} />
          <meshStandardMaterial map={warning} roughness={0.7} />
        </mesh>
        <Lamp position={[3.5, 2.4, D / 2 + 0.4]} intensity={4} distance={8} color="#ffd18a" bulb={0.06} />
        {/* Radio mast */}
        <mesh position={[-2, H + 3, -1]} material={m.steel}>
          <cylinderGeometry args={[0.05, 0.08, 6, 8]} />
        </mesh>
        <mesh position={[-2, H + 6.1, -1]}>
          <sphereGeometry args={[0.12, 10, 8]} />
          <meshBasicMaterial color="#ff3b2a" toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}
