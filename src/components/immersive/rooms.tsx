import { useMemo } from 'react';
import * as THREE from 'three';
import { glassMaterial } from './kit';
import type { Vec3 } from './types';

export type WallSide = 'n' | 's' | 'e' | 'w';

export interface Opening {
  wall: WallSide;
  /** Centre of the opening along the wall, in room coordinates (x for n/s walls, z for e/w walls). */
  at: number;
  /** Height of the opening's bottom edge above the floor. */
  y: number;
  w: number;
  h: number;
  /** Round the top into an arch. */
  arch?: boolean;
  /** A round porthole (diameter w) centred in the w × h box. */
  round?: boolean;
}

export function wallShape(
  length: number,
  height: number,
  holes: { u: number; y: number; w: number; h: number; arch?: boolean; round?: boolean }[],
) {
  const s = new THREE.Shape();
  s.moveTo(-length / 2, 0);
  s.lineTo(length / 2, 0);
  s.lineTo(length / 2, height);
  s.lineTo(-length / 2, height);
  s.lineTo(-length / 2, 0);
  holes.forEach((o) => {
    const p = new THREE.Path();
    const x0 = o.u - o.w / 2;
    const x1 = o.u + o.w / 2;
    if (o.round) {
      p.absarc(o.u, o.y + o.h / 2, o.w / 2, 0, Math.PI * 2, true);
    } else if (o.arch) {
      const r = o.w / 2;
      const spring = o.y + o.h - r;
      p.moveTo(x0, o.y);
      p.lineTo(x1, o.y);
      p.lineTo(x1, spring);
      p.absarc(o.u, spring, r, 0, Math.PI, false);
      p.lineTo(x0, o.y);
    } else {
      p.moveTo(x0, o.y);
      p.lineTo(x1, o.y);
      p.lineTo(x1, o.y + o.h);
      p.lineTo(x0, o.y + o.h);
      p.lineTo(x0, o.y);
    }
    s.holes.push(p);
  });
  return s;
}

/** u coordinate on a wall's shape for a world position along that wall. */
function uFor(wall: WallSide, at: number) {
  return wall === 'n' || wall === 'e' ? at : -at;
}

/**
 * A box room with walls that face inward, optional ceiling, and window or door
 * openings cut out of the walls. Texture coordinates are in metres, so a
 * texture with repeat (0.5, 0.5) tiles every two metres.
 */
export function Room({
  w,
  d,
  h,
  wall,
  floor,
  ceiling,
  openings = [],
  position = [0, 0, 0],
  skip = [],
  outside,
  thickness = 0.25,
}: {
  w: number;
  d: number;
  h: number;
  wall: THREE.Material;
  floor?: THREE.Material;
  ceiling?: THREE.Material;
  openings?: Opening[];
  position?: Vec3;
  /** Walls to leave out (e.g. an open loggia). */
  skip?: WallSide[];
  /** Material for the outer face of the walls (seen from outside). */
  outside?: THREE.Material;
  thickness?: number;
}) {
  const walls = useMemo(() => {
    const defs: { side: WallSide; len: number; pos: Vec3; rot: number }[] = [
      { side: 'n', len: w, pos: [0, 0, -d / 2], rot: 0 },
      { side: 's', len: w, pos: [0, 0, d / 2], rot: Math.PI },
      { side: 'w', len: d, pos: [-w / 2, 0, 0], rot: Math.PI / 2 },
      { side: 'e', len: d, pos: [w / 2, 0, 0], rot: -Math.PI / 2 },
    ];
    return defs
      .filter((def) => !skip.includes(def.side))
      .map((def) => {
        const holes = openings.filter((o) => o.wall === def.side).map((o) => ({ ...o, u: uFor(def.side, o.at) }));
        const geo = new THREE.ShapeGeometry(wallShape(def.len, h, holes), 24);
        const outer = outside
          ? new THREE.ShapeGeometry(wallShape(def.len + thickness * 2, h, holes.map((o) => ({ ...o, u: -o.u }))), 24)
          : null;
        // Jambs: short boxes lining each opening so the wall reads as thick.
        const jambs = holes.map((o) => ({ ...o }));
        return { ...def, geo, outer, jambs };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, d, h, JSON.stringify(openings), skip.join(',')]);

  const floorGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [w, d]);

  return (
    <group position={position}>
      {walls.map((wl) => (
        <group key={wl.side} position={wl.pos} rotation-y={wl.rot}>
          <mesh geometry={wl.geo} material={wall} receiveShadow castShadow />
          {wl.outer && outside && (
            <mesh geometry={wl.outer} material={outside} position={[0, 0, -thickness]} rotation-y={Math.PI} castShadow />
          )}
          {outside &&
            wl.jambs.filter((o) => !o.round).map((o, i) => (
              <group key={i}>
                <mesh position={[o.u - o.w / 2, o.y + o.h / 2, -thickness / 2]} material={wall}>
                  <boxGeometry args={[0.01, o.h, thickness]} />
                </mesh>
                <mesh position={[o.u + o.w / 2, o.y + o.h / 2, -thickness / 2]} material={wall}>
                  <boxGeometry args={[0.01, o.h, thickness]} />
                </mesh>
                {o.y > 0.01 && (
                  <mesh position={[o.u, o.y, -thickness / 2]} material={wall}>
                    <boxGeometry args={[o.w, 0.01, thickness]} />
                  </mesh>
                )}
              </group>
            ))}
        </group>
      ))}
      {floor && <mesh geometry={floorGeo} material={floor} receiveShadow />}
      {ceiling && <mesh geometry={floorGeo} material={ceiling} position={[0, h, 0]} rotation-x={Math.PI} />}
    </group>
  );
}

/** A window: frame, mullions and glass, sitting in a wall opening. */
export function WindowFrame({
  position,
  rotationY = 0,
  w,
  h,
  cols = 2,
  rows = 2,
  frame,
  glass,
  depth = 0.08,
  bar = 0.05,
}: {
  position: Vec3;
  rotationY?: number;
  w: number;
  h: number;
  cols?: number;
  rows?: number;
  frame: THREE.Material;
  glass?: THREE.Material;
  depth?: number;
  bar?: number;
}) {
  const g = useMemo(() => glass ?? glassMaterial(), [glass]);
  const bars: { p: Vec3; s: Vec3 }[] = [];
  for (let i = 0; i <= cols; i++) bars.push({ p: [-w / 2 + (w * i) / cols, h / 2, 0], s: [bar, h, depth] });
  for (let j = 0; j <= rows; j++) bars.push({ p: [0, (h * j) / rows, 0], s: [w, bar, depth] });
  return (
    <group position={position} rotation-y={rotationY}>
      {bars.map((b, i) => (
        <mesh key={i} position={b.p} material={frame} castShadow>
          <boxGeometry args={b.s} />
        </mesh>
      ))}
      <mesh position={[0, h / 2, 0]} material={g}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
}

/** Positions/rotations for putting something flush on a Room wall, facing into the room. */
export function onWall(side: WallSide, roomW: number, roomD: number, at: number, y: number, inset = 0.01): { position: Vec3; rotationY: number } {
  switch (side) {
    case 'n':
      return { position: [at, y, -roomD / 2 + inset], rotationY: 0 };
    case 's':
      return { position: [at, y, roomD / 2 - inset], rotationY: Math.PI };
    case 'w':
      return { position: [-roomW / 2 + inset, y, at], rotationY: Math.PI / 2 };
    case 'e':
      return { position: [roomW / 2 - inset, y, at], rotationY: -Math.PI / 2 };
  }
}

/** Simple furniture block with a material, casting and receiving shadows. */
export function Block({
  size,
  position,
  material,
  rotation = [0, 0, 0],
}: {
  size: Vec3;
  position: Vec3;
  material: THREE.Material;
  rotation?: Vec3;
}) {
  return (
    <mesh position={position} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

/** A canvas-textured picture, map, poster or screen hung on a wall. */
export function Picture({
  position,
  rotationY = 0,
  w,
  h,
  map,
  frame,
  emissive = false,
}: {
  position: Vec3;
  rotationY?: number;
  w: number;
  h: number;
  map: THREE.Texture;
  frame?: THREE.Material;
  emissive?: boolean;
}) {
  return (
    <group position={position} rotation-y={rotationY}>
      {frame && (
        <mesh position={[0, 0, 0.01]} material={frame} castShadow>
          <boxGeometry args={[w + 0.08, h + 0.08, 0.03]} />
        </mesh>
      )}
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[w, h]} />
        {emissive ? <meshBasicMaterial map={map} toneMapped={false} /> : <meshStandardMaterial map={map} roughness={0.8} />}
      </mesh>
    </group>
  );
}
