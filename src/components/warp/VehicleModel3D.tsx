import { flight, drive, stoneScale, ease } from './journey';
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { VEHICLE_MODEL_PATHS, type TeleportationMethodId } from './types';

// A small lens bloom attached to the physical emitter. Its falloff is
// bounded in model space, so the backdrop keeps its own colour.
function LensGlow({
  stateRef,
  beacon = false,
}: {
  stateRef: React.MutableRefObject<VehicleAnimationState>;
  beacon?: boolean;
}) {
  const ref = useRef<THREE.SpriteMaterial>(null);
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    falloff.addColorStop(0, '#fff');
    falloff.addColorStop(0.18, beacon ? '#fff2acbd' : '#85ffb3c9');
    falloff.addColorStop(0.44, beacon ? '#ffac453d' : '#26ff9338');
    falloff.addColorStop(1, '#fff0');
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [beacon]);
  useEffect(() => () => map.dispose(), [map]);
  useFrame(() => {
    const p = stateRef.current.progress;
    if (ref.current)
      ref.current.opacity = stateRef.current.interactive
        ? 0
        : beacon
          ? 0.66 * flight(p).pulse
          : 0.46 * ease(p, 0.411, 0.73) * (1 - ease(p, 0.762, 0.83));
  });
  const size = beacon ? 0.63 : 0.84;
  return (
    <sprite position={beacon ? [0, 1.772, 0] : [0, 0.16, 0.33]} scale={[size, size, 1]}>
      <spriteMaterial
        ref={ref}
        map={map}
        transparent
        depthTest={false}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </sprite>
  );
}

export interface VehicleAnimationState {
  /** Normalized progress 0..1 when driving a choreographed Design Spell warp */
  progress: number;
  /** Interactive mode (used on BookingConfirmation 3D miniature charm) */
  interactive?: boolean;
  /** Pointer normalized hover coordinates (-1..1) for live studio tilt */
  pointerX?: number;
  pointerY?: number;
  /** Interactive spell toggled / triggered state */
  spellActive?: boolean;
  /** Increments on each click to drive one-shot playful impulses */
  spellPulseCount?: number;
}

interface VehicleModel3DProps {
  method: TeleportationMethodId;
  stateRef: React.MutableRefObject<VehicleAnimationState>;
}

/** Smooth cubic ease helpers */
function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Safely clone a loaded GLTF scene and all MeshStandardMaterials so multiple instances
 * (e.g., warp stage + confirmation miniature) never mutate shared cached materials.
 */
function cloneSceneWithMaterials(source: THREE.Object3D, preEnableTransparency = false) {
  const root = source.clone(true);
  const allMaterials: THREE.MeshStandardMaterial[] = [];

  root.traverse(obj => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const prepare = (m: THREE.Material) => {
        const cloned = m.clone() as THREE.MeshStandardMaterial;
        if (preEnableTransparency) {
          cloned.transparent = true;
          cloned.depthWrite = true;
        }
        allMaterials.push(cloned);
        return cloned;
      };
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(prepare);
      } else if (mesh.material) {
        mesh.material = prepare(mesh.material);
      }
    }
  });

  return { root, allMaterials };
}

/**
 * Articulated Blender 3D DeLorean DMC-12 with spring-damped gull-wing doors,
 * a driver’s-eye camera path, a sprung latch and animated instruments.
 */
const DIGITS = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
const DeloreanModel: React.FC<{
  stateRef: React.MutableRefObject<VehicleAnimationState>;
}> = ({ stateRef }) => {
  const gltf = useGLTF(VEHICLE_MODEL_PATHS.delorean);
  const groupRef = useRef<THREE.Group>(null);
  const headlightGlowRef = useRef<THREE.PointLight>(null);

  // Smooth interactive spring values
  const springRef = useRef({
    doorOpen: 1,
    rotY: -0.52,
    rotX: 0.05,
    wheelSpin: 0,
    headlightBoost: 0,
    bounceY: 0,
    lastPulse: 0,
  });

  const rig = useMemo(() => {
    const { root, allMaterials } = cloneSceneWithMaterials(gltf.scene);
    const segments = allMaterials.flatMap(material => {
      const id = /^Speed_(\d)_(\d)/.exec(material.name);
      return id ? [{ material, digit: Number(id[1]), bit: 1 << Number(id[2]) }] : [];
    });
    const leftDoor = root.getObjectByName('LeftDoorPivot') ?? null;
    const rightDoor = root.getObjectByName('RightDoorPivot') ?? null;
    const leftOpenZ = leftDoor ? leftDoor.rotation.z : -1.15;
    const rightOpenZ = rightDoor ? rightDoor.rotation.z : 1.15;

    const wheels = ['WheelFL', 'WheelFR', 'WheelRL', 'WheelRR']
      .map(n => root.getObjectByName(n))
      .filter((o): o is THREE.Object3D => Boolean(o));

    const headlightMats: THREE.MeshStandardMaterial[] = [];

    root.traverse(obj => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mesh.name.startsWith('Headlight_') || mat.name === 'DeloreanHeadlight') {
          headlightMats.push(mat);
        }
      }
    });

    return {
      root,
      allMaterials,
      leftDoor,
      rightDoor,
      leftOpenZ,
      rightOpenZ,
      wheels,
      headlightMats,
      segments,
      speedHand: root.getObjectByName('SpeedHand'),
      tachHand: root.getObjectByName('TachHand'),
    };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach(m => m.dispose());
    };
  }, [rig]);

  useFrame(({ camera }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = stateRef.current;
    const group = groupRef.current;
    if (!group) return;

    if (state.interactive) {
      const sp = springRef.current;
      // Click toggles gull-wing doors open/closed + flashes headlights + revs wheels!
      const targetDoor = state.spellActive ? 0.0 : 1.0;
      sp.doorOpen += (targetDoor - sp.doorOpen) * Math.min(1, dt * 8.5);

      if ((state.spellPulseCount ?? 0) !== sp.lastPulse) {
        sp.lastPulse = state.spellPulseCount ?? 0;
        sp.headlightBoost = 1.0;
        sp.bounceY = 0.08;
      }
      sp.headlightBoost = Math.max(0, sp.headlightBoost - dt * 1.4);
      sp.bounceY *= Math.exp(-dt * 9);

      const targetRotY = -0.52 + (state.pointerX ?? 0) * 0.48;
      const targetRotX = 0.06 + (state.pointerY ?? 0) * 0.16;
      sp.rotY += (targetRotY - sp.rotY) * Math.min(1, dt * 6);
      sp.rotX += (targetRotX - sp.rotX) * Math.min(1, dt * 6);

      group.position.set(0, -0.44 + sp.bounceY, 0);
      group.rotation.set(sp.rotX, sp.rotY, 0);
      group.scale.setScalar(1.05);

      if (rig.leftDoor) rig.leftDoor.rotation.z = rig.leftOpenZ * sp.doorOpen;
      if (rig.rightDoor) rig.rightDoor.rotation.z = rig.rightOpenZ * sp.doorOpen;

      if (sp.headlightBoost > 0.01) {
        sp.wheelSpin += dt * 14 * sp.headlightBoost;
        rig.wheels.forEach(w => {
          w.rotation.x = sp.wheelSpin;
        });
      }

      const hlIntensity = 0.45 + (1 - sp.doorOpen) * 1.4 + sp.headlightBoost * 2.4;
      rig.headlightMats.forEach(m => {
        m.emissiveIntensity = hlIntensity;
      });
      if (headlightGlowRef.current) {
        headlightGlowRef.current.intensity = (1 - sp.doorOpen) * 0.8 + sp.headlightBoost * 2.2;
      }
      return;
    }

    const p = state.progress;
    const { x, y, z, pitch, yaw, fov, speed } = drive(p);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(x, y, z);
    cam.rotation.set(pitch, yaw, 0, 'YXZ');
    cam.near = 0.005;
    cam.fov = fov;
    cam.updateProjectionMatrix();
    const latch = ease(p, 0.41, 0.531);
    if (rig.leftDoor) rig.leftDoor.rotation.z = rig.leftOpenZ * (1 - ease(p, 0.249, 0.375));
    if (rig.rightDoor) rig.rightDoor.rotation.z = rig.rightOpenZ * (1 - latch);
    const rebound = (t: number) => Math.sin(t * 42) * Math.exp(-13 * t);
    group.position.y = p > 0.525 ? -0.011 * rebound((p - 0.525) * 3.6) : 0;
    rig.wheels.forEach(w => (w.rotation.x = -speed * 0.93));
    if (rig.speedHand) rig.speedHand.rotation.z = -2.23 + speed * 0.045;
    if (rig.tachHand)
      rig.tachHand.rotation.z = -1.64 + speed * 0.037 + 0.25 * Math.sin(speed * 0.12);
    rig.segments.forEach(({ material, digit, bit }) => {
      const n = digit ? speed % 10 : Math.floor(speed / 10);
      material.emissive.setRGB(1, 0.237, 0.036);
      material.emissiveIntensity = p > 0.422 && DIGITS[n] & bit ? 1.62 : 0;
    });
    const on = ease(p, 0.11, 0.162);
    rig.headlightMats.forEach(m => (m.emissiveIntensity = 0.25 + on * 1.52));
    if (headlightGlowRef.current) headlightGlowRef.current.intensity = 0.18 * on;
  });

  return (
    <>
      <group ref={groupRef}>
        <pointLight
          position={[0.08, 0.716, -0.04]}
          intensity={0.024}
          color="#fff1db"
          distance={0.5}
        />
        <primitive object={rig.root} />
        <pointLight
          ref={headlightGlowRef}
          position={[0, 0.42, 1.48]}
          color="#fff1cc"
          intensity={0}
          distance={3.4}
          decay={2}
        />
      </group>
    </>
  );
};

/**
 * Articulated Blender 3D TARDIS with warm gold lantern & 6-pane window brightening,
 * a resonant lift and a bank into the vortex.
 */
const TardisModel: React.FC<{
  stateRef: React.MutableRefObject<VehicleAnimationState>;
}> = ({ stateRef }) => {
  const gltf = useGLTF(VEHICLE_MODEL_PATHS.tardis);
  const groupRef = useRef<THREE.Group>(null);
  const lanternLightRef = useRef<THREE.PointLight>(null);

  const springRef = useRef({
    rotY: 0.66,
    rotX: 0.04,
    phaseTimer: 0,
    lastPulse: 0,
  });

  const rig = useMemo(() => {
    const { root, allMaterials } = cloneSceneWithMaterials(
      gltf.scene,
      !!stateRef.current.interactive
    );
    const beaconMats: THREE.MeshStandardMaterial[] = [];
    const windowMats: THREE.MeshStandardMaterial[] = [];

    allMaterials.forEach(mat => {
      if (mat.name === 'TardisBeaconGlow') beaconMats.push(mat);
      if (mat.name === 'TardisWindowGlow') windowMats.push(mat);
    });

    return {
      root,
      allMaterials,
      beaconMats,
      windowMats,
    };
  }, [gltf.scene, stateRef]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach(m => m.dispose());
    };
  }, [rig]);

  useFrame((clockState, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = stateRef.current;
    const group = groupRef.current;
    if (!group) return;

    if (state.interactive) {
      const sp = springRef.current;
      if ((state.spellPulseCount ?? 0) !== sp.lastPulse) {
        sp.lastPulse = state.spellPulseCount ?? 0;
        sp.phaseTimer = 1.0;
      }
      sp.phaseTimer = Math.max(0, sp.phaseTimer - dt * 1.15);

      const targetRotY = 0.66 + (state.pointerX ?? 0) * 0.55;
      const targetRotX = 0.04 + (state.pointerY ?? 0) * 0.16;
      sp.rotY += (targetRotY - sp.rotY) * Math.min(1, dt * 6);
      sp.rotX += (targetRotX - sp.rotX) * Math.min(1, dt * 6);

      const pulseWave = sp.phaseTimer > 0 ? Math.sin(sp.phaseTimer * Math.PI * 3) : 0;
      const levitateY =
        Math.sin(sp.phaseTimer * Math.PI) * 0.18 +
        Math.sin(clockState.clock.elapsedTime * 1.8) * 0.015;
      const opacity =
        sp.phaseTimer > 0 ? 0.58 + 0.42 * Math.abs(Math.cos(sp.phaseTimer * Math.PI * 2.5)) : 1.0;

      group.position.set(0, -0.78 + levitateY, 0);
      group.rotation.set(
        sp.rotX,
        sp.rotY + (1 - sp.phaseTimer) * (sp.phaseTimer > 0 ? 0.25 : 0),
        pulseWave * 0.04
      );
      group.scale.setScalar(0.96);

      rig.allMaterials.forEach(m => {
        m.opacity = opacity;
      });
      const glow = 1.0 + Math.sin(sp.phaseTimer * Math.PI) * 2.6;
      rig.beaconMats.forEach(m => {
        m.emissiveIntensity = 2.4 * glow;
      });
      rig.windowMats.forEach(m => {
        m.emissiveIntensity = 1.6 * (0.9 + glow * 0.5);
      });
      if (lanternLightRef.current) {
        lanternLightRef.current.intensity = 1.2 + Math.sin(sp.phaseTimer * Math.PI) * 3.5;
      }
      return;
    }

    const p = state.progress;
    const { x, y, z, pitch, yaw, bank, size, pulse: lanternPulse } = flight(p);
    // Rotate about the centre of mass, not the bottom of the plinth.
    group.rotation.set(pitch, yaw, bank, 'ZXY');
    group.scale.setScalar(size);
    group.position.set(0, -0.89 * size, 0).applyEuler(group.rotation);
    group.position.x += x;
    group.position.y += y;
    group.position.z += z;
    const lanternBoost = 1.6 + lanternPulse * 7.8;
    rig.beaconMats.forEach(m => {
      m.emissiveIntensity = lanternBoost;
    });
    rig.windowMats.forEach(m => {
      m.emissiveIntensity = 1.4 + lanternPulse * 2.2;
    });
    if (lanternLightRef.current) {
      lanternLightRef.current.intensity = 0.06 + lanternPulse * 0.8;
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={rig.root} />
      <LensGlow stateRef={stateRef} beacon />
      <pointLight
        ref={lanternLightRef}
        position={[0, 1.78, 0]}
        color="#ffcf6e"
        intensity={1.2}
        distance={4.2}
        decay={2}
      />
    </group>
  );
};

/**
 * Articulated Blender 3D Doctor Strange Eye of Agamotto (Time Stone)
 * Pivoted cleanly at the braided red-and-black figure-8 cord apex for real pendulum swing,
 * with counter-rotating golden iris rings (IrisRingOuter, IrisRingInner) revealing the emerald core.
 */
const TimeStoneModel: React.FC<{
  stateRef: React.MutableRefObject<VehicleAnimationState>;
}> = ({ stateRef }) => {
  const gltf = useGLTF(VEHICLE_MODEL_PATHS['time-stone']);
  const pendulumPivotRef = useRef<THREE.Group>(null);
  const emeraldLightRef = useRef<THREE.PointLight>(null);

  const springRef = useRef({
    irisOpen: 0,
    rotY: 0.14,
    rotX: 0.04,
    swingZ: 0,
    swingVel: 0,
    lastPulse: 0,
  });

  const rig = useMemo(() => {
    const { root, allMaterials } = cloneSceneWithMaterials(gltf.scene);
    const irisOuter = root.getObjectByName('IrisRingOuter') ?? null;
    const irisInner = root.getObjectByName('IrisRingInner') ?? null;
    const coreObj = root.getObjectByName('TimeStoneCore') ?? null;

    const emeraldMats: THREE.MeshStandardMaterial[] = [];
    if (coreObj && (coreObj as THREE.Mesh).isMesh) {
      emeraldMats.push((coreObj as THREE.Mesh).material as THREE.MeshStandardMaterial);
    }
    allMaterials.forEach(m => {
      if (m.name === 'TimeStoneEmerald' && !emeraldMats.includes(m)) {
        emeraldMats.push(m);
      }
    });

    return { root, allMaterials, irisOuter, irisInner, coreObj, emeraldMats };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach(m => m.dispose());
    };
  }, [rig]);

  useFrame((clockState, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = stateRef.current;
    const pivot = pendulumPivotRef.current;
    if (!pivot) return;

    if (state.interactive) {
      const sp = springRef.current;
      const targetIris = state.spellActive ? 1.0 : 0.0;
      sp.irisOpen += (targetIris - sp.irisOpen) * Math.min(1, dt * 6.5);

      if ((state.spellPulseCount ?? 0) !== sp.lastPulse) {
        sp.lastPulse = state.spellPulseCount ?? 0;
        sp.swingVel += 1.45;
      }

      // Natural damped pendulum physics on cord apex
      const gravity = -16.0 * sp.swingZ;
      const damping = -3.4 * sp.swingVel;
      sp.swingVel += (gravity + damping) * dt;
      sp.swingZ += sp.swingVel * dt;

      const targetRotY = 0.12 + (state.pointerX ?? 0) * 0.52;
      const targetRotX = 0.03 + (state.pointerY ?? 0) * 0.16;
      sp.rotY += (targetRotY - sp.rotY) * Math.min(1, dt * 6);
      sp.rotX += (targetRotX - sp.rotX) * Math.min(1, dt * 6);

      const idleBreath = Math.sin(clockState.clock.elapsedTime * 1.7) * 0.035;
      pivot.position.set(0, 1.05, 0);
      pivot.rotation.set(sp.rotX, sp.rotY, sp.swingZ + idleBreath);
      pivot.scale.setScalar(0.95);

      if (rig.irisOuter) {
        rig.irisOuter.rotation.z = sp.irisOpen * 1.18;
        rig.irisOuter.scale.setScalar(1 + sp.irisOpen * 0.11);
      }
      if (rig.irisInner) {
        rig.irisInner.rotation.z = -sp.irisOpen * 1.65;
        rig.irisInner.scale.setScalar(1 + sp.irisOpen * 0.15);
      }
      if (rig.coreObj) {
        rig.coreObj.scale.setScalar(1 + sp.irisOpen * 0.14);
      }
      rig.emeraldMats.forEach(m => {
        m.emissiveIntensity = 1.35 + sp.irisOpen * 2.5;
      });
      if (emeraldLightRef.current) {
        emeraldLightRef.current.intensity = 0.65 + sp.irisOpen * 3.0;
      }
      return;
    }

    const p = clamp01(state.progress);

    // Swing from the cord apex, then rack in on the jewel.
    const enterT = clamp01(p / 0.16);
    const dropY = (1 - easeOutCubic(enterT)) * 0.4;
    const focus = ease(p, 0.142, 0.453);
    const dampedSwing = (1 - focus) * Math.sin(p * Math.PI * 3.4) * Math.exp(-p * 3.6) * 0.32;

    // Smoothly tilts to face camera squarely as iris opens
    const faceCameraYaw = 0.34 * (1 - easeInOutCubic(clamp01((p - 0.1) / 0.32)));

    const irisT = ease(p, 0.285, 0.679);
    if (rig.irisOuter) {
      rig.irisOuter.rotation.z = -irisT * 3.45;
      rig.irisOuter.scale.setScalar(1 + irisT * 0.14);
    }
    if (rig.irisInner) {
      rig.irisInner.rotation.z = irisT * 3.19;
      rig.irisInner.scale.setScalar(1 + irisT * 0.18);
    }

    const bloomT = easeOutCubic(clamp01((p - 0.422) / 0.325));
    // Keep the jewel on the optical axis as the camera pushes through the cage.
    const zoom = stoneScale(p);

    if (rig.coreObj) rig.coreObj.scale.setScalar(1 + bloomT * 0.09);
    rig.emeraldMats.forEach(m => {
      m.emissiveIntensity = 0.155 + irisT * 0.155 + bloomT ** 4 * 0.69;
    });
    if (emeraldLightRef.current) emeraldLightRef.current.intensity = 0.004 + bloomT * 0.29;
    pivot.position.set(0, dropY + zoom * (1.08 + 0.81 * focus), 0);
    pivot.rotation.set(0, faceCameraYaw, dampedSwing);
    pivot.scale.setScalar(zoom);
  });

  return (
    <group ref={pendulumPivotRef} position={[0, 1.04, 0]}>
      {/* Offset so cord apex (Y=2.05 in GLB) sits right at pendulum pivot origin */}
      <group position={[0, -2.05, 0]}>
        <primitive object={rig.root} />
        <LensGlow stateRef={stateRef} />
        <pointLight
          ref={emeraldLightRef}
          position={[0, 0.16, 0.42]}
          color="#2ce878"
          intensity={0.8}
          distance={3.6}
          decay={2}
        />
      </group>
    </group>
  );
};

export const VehicleModel3D: React.FC<VehicleModel3DProps> = ({ method, stateRef }) => {
  if (method === 'delorean') {
    return <DeloreanModel stateRef={stateRef} />;
  }
  if (method === 'tardis') {
    return <TardisModel stateRef={stateRef} />;
  }
  return <TimeStoneModel stateRef={stateRef} />;
};
