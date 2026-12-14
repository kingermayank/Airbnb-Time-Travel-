import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { Viewpoint } from './types';

export interface LookInput {
  /** Accumulated drag deltas in pixels since the last frame. */
  dx: number;
  dy: number;
  /** Field-of-view change requested since the last frame (degrees). */
  dfov: number;
  /** Time of the last user input (ms), for the idle drift. */
  lastInput: number;
}

export function anglesFor(view: Viewpoint) {
  const dir = new THREE.Vector3(
    view.look[0] - view.position[0],
    view.look[1] - view.position[1],
    view.look[2] - view.position[2],
  );
  const yaw = Math.atan2(-dir.x, -dir.z);
  const pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
  return { yaw, pitch };
}

function shortest(from: number, to: number) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d;
}

/**
 * First-person look-around camera. The eye glides between viewpoints;
 * dragging turns the head, the wheel or a pinch zooms, and the view drifts
 * slowly on its own after a few idle seconds.
 */
export function LookRig({
  view,
  input,
  reducedMotion,
}: {
  view: Viewpoint;
  input: { current: LookInput };
  reducedMotion: boolean;
}) {
  const { camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const state = useRef({
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    fov: view.fov ?? 62,
    targetFov: view.fov ?? 62,
    pos: new THREE.Vector3(...view.position),
    targetPos: new THREE.Vector3(...view.position),
    first: true,
  });

  useEffect(() => {
    const s = state.current;
    const { yaw, pitch } = anglesFor(view);
    s.targetPos.set(...view.position);
    s.targetYaw = shortest(s.yaw, yaw);
    s.targetPitch = pitch;
    s.targetFov = view.fov ?? 62;
    if (s.first || reducedMotion) {
      s.first = false;
      s.pos.copy(s.targetPos);
      s.yaw = s.targetYaw;
      s.pitch = s.targetPitch;
      s.fov = s.targetFov;
    }
  }, [view, reducedMotion]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = state.current;
    const inp = input.current;
    // Narrow screens feel better with a slightly wider view.
    const portraitBoost = size.width < size.height ? 12 : 0;

    const turn = (0.0045 * s.fov) / 62;
    if (inp.dx || inp.dy) {
      s.targetYaw += inp.dx * turn;
      s.targetPitch += inp.dy * turn;
      inp.dx = 0;
      inp.dy = 0;
    }
    if (inp.dfov) {
      s.targetFov = THREE.MathUtils.clamp(s.targetFov + inp.dfov, 30, 85);
      inp.dfov = 0;
    }
    s.targetPitch = THREE.MathUtils.clamp(s.targetPitch, -1.25, 1.25);

    if (!reducedMotion && performance.now() - inp.lastInput > 6000) {
      s.targetYaw += dt * 0.035;
    }

    const k = 1 - Math.exp(-dt * 6);
    const kp = 1 - Math.exp(-dt * 2.4);
    s.yaw += (s.targetYaw - s.yaw) * k;
    s.pitch += (s.targetPitch - s.pitch) * k;
    s.fov += (s.targetFov - s.fov) * k;
    s.pos.lerp(s.targetPos, kp);

    cam.position.copy(s.pos);
    cam.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
    const fov = s.fov + portraitBoost;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  });

  return null;
}
