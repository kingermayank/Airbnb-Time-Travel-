import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { VEHICLE_MODEL_PATHS, type TeleportationMethodId } from './types';

// Preload all three Blender-sculpted studio GLBs eagerly
useGLTF.preload(VEHICLE_MODEL_PATHS.delorean);
useGLTF.preload(VEHICLE_MODEL_PATHS.tardis);
useGLTF.preload(VEHICLE_MODEL_PATHS['time-stone']);

export interface VehicleAnimationState {
  /** Normalized progress 0..1 when driving a choreographed Design Spell warp */
  progress: number;
  destinationImage?: string;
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
  /** Optional ref updated each frame with desired ContactShadows opacity (0..1) and blur */
  shadowRef?: React.MutableRefObject<{ opacity: number; scale: number; blur: number }>;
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

function easeOutBack(t: number, overshoot = 1.45) {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

function easeInQuart(t: number) {
  const x = clamp01(t);
  return x * x * x * x;
}

/**
 * Safely clone a loaded GLTF scene and all MeshStandardMaterials so multiple instances
 * (e.g., warp stage + confirmation miniature) never mutate shared cached materials.
 */
function cloneSceneWithMaterials(source: THREE.Object3D, preEnableTransparency = false) {
  const root = source.clone(true);
  const allMaterials: THREE.MeshStandardMaterial[] = [];

  root.traverse((obj) => {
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
 * quad headlights ignition, suspension squat, turbine wheel spin, and twin warm light trails.
 */
const DeloreanModel: React.FC<{
  stateRef: React.MutableRefObject<VehicleAnimationState>;
  shadowRef?: React.MutableRefObject<{ opacity: number; scale: number; blur: number }>;
}> = ({ stateRef, shadowRef }) => {
  const gltf = useGLTF(VEHICLE_MODEL_PATHS.delorean);
  const groupRef = useRef<THREE.Group>(null);
  const trailsGroupRef = useRef<THREE.Group>(null);
  const leftTrailMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightTrailMatRef = useRef<THREE.MeshBasicMaterial>(null);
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
    const leftDoor = root.getObjectByName('LeftDoorPivot') ?? null;
    const rightDoor = root.getObjectByName('RightDoorPivot') ?? null;
    const leftOpenZ = leftDoor ? leftDoor.rotation.z : -1.15;
    const rightOpenZ = rightDoor ? rightDoor.rotation.z : 1.15;

    const wheels = ['WheelFL', 'WheelFR', 'WheelRL', 'WheelRR']
      .map((n) => root.getObjectByName(n))
      .filter((o): o is THREE.Object3D => Boolean(o));

    const headlightMats: THREE.MeshStandardMaterial[] = [];
    const taillightMats: THREE.MeshStandardMaterial[] = [];
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mesh.name.startsWith('Headlight_') || mat.name === 'DeloreanHeadlight') {
          headlightMats.push(mat);
        }
        if (mesh.name.startsWith('Taillight_') || mat.name === 'DeloreanTaillight') {
          taillightMats.push(mat);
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
      taillightMats,
    };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach((m) => m.dispose());
    };
  }, [rig]);

  useFrame((_, rawDelta) => {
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
        rig.wheels.forEach((w) => {
          w.rotation.x = sp.wheelSpin;
        });
      }

      const hlIntensity = 0.45 + (1 - sp.doorOpen) * 1.4 + sp.headlightBoost * 2.4;
      rig.headlightMats.forEach((m) => {
        m.emissiveIntensity = hlIntensity;
      });
      if (headlightGlowRef.current) {
        headlightGlowRef.current.intensity = (1 - sp.doorOpen) * 0.8 + sp.headlightBoost * 2.2;
      }
      if (trailsGroupRef.current) trailsGroupRef.current.visible = false;
      return;
    }

    // ── Choreographed Design Spell Warp Sequence (0..1 over ~3.25s) ──
    const p = clamp01(state.progress);

    // Phase 1 (0.00 -> 0.22): Crisp drop onto bright studio floor with gull-wings wide open (matching delorean.png!)
    const dropT = clamp01(p / 0.22);
    const dropY = (1 - easeOutBack(dropT, 1.15)) * 1.35;

    // Phase 2 (0.24 -> 0.46): Gull-wing doors swing cleanly shut with cushioned hydraulic settle
    const doorCloseT = clamp01((p - 0.24) / 0.22);
    const doorOpenAmount = 1 - easeInOutCubic(doorCloseT);
    // Tiny suspension compression dip right as doors latch (p ~ 0.45)
    const latchDip = Math.exp(-Math.pow((p - 0.45) / 0.045, 2)) * 0.045;

    // Phase 3 (0.45 -> 0.68): Quad headlights ignite, car squats slightly & rotates to heroic launch angle while turbine wheels rev
    const revT = clamp01((p - 0.44) / 0.24);
    const revSquat = Math.sin(revT * Math.PI) * 0.032;
    const revPitch = -Math.sin(revT * Math.PI) * 0.045; // nose lifts slightly under torque!

    // Phase 4 (0.66 -> 1.00): Elastic brisk launch forward off-frame leaving twin warm amber light trails
    const launchT = clamp01((p - 0.60) / 0.40);
    const launchEase = easeInQuart(launchT);
    const forwardDist = launchEase * 9;

    // Heroic studio 3/4 angle matching delorean.png (-0.58 rad) smoothly turning slightly toward launch vector
    const baseYaw = -0.58 + easeInOutCubic(clamp01((p - 0.45) / 0.32)) * -0.58;
    const launchX = Math.sin(baseYaw) * forwardDist;
    const launchZ = Math.cos(baseYaw) * forwardDist;

    // Scale pop-in on entry
    const entryScale = 0.88 + easeOutCubic(clamp01(p / 0.16)) * 0.12;
    const stretchZ = 1 + launchEase * 0.16;

    group.position.set(launchX, -0.42 + dropY - latchDip - revSquat, launchZ);
    group.rotation.set(revPitch + launchEase * -0.04, baseYaw, 0);
    group.scale.set(entryScale * 0.96, entryScale * 0.96, entryScale * 0.96 * stretchZ);

    if (rig.leftDoor) rig.leftDoor.rotation.z = rig.leftOpenZ * doorOpenAmount;
    if (rig.rightDoor) rig.rightDoor.rotation.z = rig.rightOpenZ * doorOpenAmount;

    // Spin turbine wheels progressively faster during rev & launch
    const wheelRate = revT * 12 + launchEase * 52;
    springRef.current.wheelSpin += dt * wheelRate;
    rig.wheels.forEach((w) => {
      w.rotation.x = springRef.current.wheelSpin;
    });

    // Headlight & taillight ignition
    const hlBloom = 0.45 + easeOutCubic(clamp01((p - 0.42) / 0.16)) * 3.4;
    rig.headlightMats.forEach((m) => {
      m.emissiveIntensity = hlBloom;
    });
    rig.taillightMats.forEach((m) => {
      m.emissiveIntensity = 1.0 + revT * 2.2;
    });
    if (headlightGlowRef.current) {
      headlightGlowRef.current.intensity = easeOutCubic(clamp01((p - 0.42) / 0.16)) * 0.25 * (1 - launchT * 0.6);
    }

    // Twin warm glowing tire trails left cleanly on the bright studio floor during launch!
    if (trailsGroupRef.current && leftTrailMatRef.current && rightTrailMatRef.current) {
      const trailReveal = clamp01((p - 0.68) / 0.18);
      const trailFade = 1 - clamp01((p - 0.88) / 0.12);
      const trailOpacity = trailReveal * trailFade * 0.85;
      trailsGroupRef.current.visible = trailOpacity > 0.01;
      trailsGroupRef.current.rotation.y = baseYaw;
      const trailLength = forwardDist + 0.02;
      trailsGroupRef.current.position.set(-0.65 * Math.sin(baseYaw), -0.415, -0.65 * Math.cos(baseYaw));
      trailsGroupRef.current.scale.set(1, 1, trailLength);
      leftTrailMatRef.current.opacity = trailOpacity;
      rightTrailMatRef.current.opacity = trailOpacity;
    }

    if (shadowRef) {
      const airborneFactor = clamp01(1 - Math.abs(dropY) * 0.45);
      const departureFade = 1 - clamp01((p - 0.72) / 0.18);
      shadowRef.current.opacity = 0.8 * airborneFactor * departureFade;
      shadowRef.current.blur = 2.1 + Math.abs(dropY) * 1.2;
      shadowRef.current.scale = 5.4;
    }
  });

  return (
    <>
      <group ref={groupRef}>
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

      {/* Subtle warm golden-amber tire glow trails on the bright studio floor during launch */}
      <group ref={trailsGroupRef} position={[0, -0.415, 0]} visible={false}>
        <mesh position={[-0.49, 0.004, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.13, 1.0]} />
          <meshBasicMaterial
            ref={leftTrailMatRef}
            color="#ff8c2b"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0.49, 0.004, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.13, 1.0]} />
          <meshBasicMaterial
            ref={rightTrailMatRef}
            color="#ff8c2b"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
};

/**
 * Articulated Blender 3D TARDIS with warm gold lantern & 6-pane window brightening,
 * a turn toward the viewer and a push through the double doors.
 */
const TardisModel: React.FC<{
  stateRef: React.MutableRefObject<VehicleAnimationState>;
  shadowRef?: React.MutableRefObject<{ opacity: number; scale: number; blur: number }>;
}> = ({ stateRef, shadowRef }) => {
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
    const { root, allMaterials } = cloneSceneWithMaterials(gltf.scene, true);
    const beaconMats: THREE.MeshStandardMaterial[] = [];
    const windowMats: THREE.MeshStandardMaterial[] = [];

    allMaterials.forEach((mat) => {
      if (mat.name === 'TardisBeaconGlow') beaconMats.push(mat);
      if (mat.name === 'TardisWindowGlow') windowMats.push(mat);
    });

    return { root, allMaterials, beaconMats, windowMats,
      west: root.getObjectByName('DoorWest'),
      east: root.getObjectByName('DoorEast'),
    };
  }, [gltf.scene]);

  const destination = stateRef.current.destinationImage;
  useEffect(() => {
    const portal = rig.root.getObjectByName('Portal') as THREE.Mesh | undefined;
    if (!portal || !destination) return;
    // Keep the luminous threshold if the host declines cross-origin textures.
    const original = portal.material;
    const view = new THREE.MeshBasicMaterial({ toneMapped: false });
    let active = true;
    const photo = new THREE.TextureLoader().load(destination, (texture) => {
      if (!active) return;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.flipY = false;
      const aspect = texture.image.width / texture.image.height;
      const aperture = 0.847 * 0.86 / 1.13;
      texture.repeat.set(Math.min(1, aperture / aspect), Math.min(1, aspect / aperture));
      texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
      view.map = texture;
      portal.material = view;
    });
    return () => {
      active = false;
      portal.material = original;
      view.dispose();
      photo.dispose();
    };
  }, [destination, rig]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach((m) => m.dispose());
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
      const levitateY = Math.sin(sp.phaseTimer * Math.PI) * 0.18 + Math.sin(clockState.clock.elapsedTime * 1.8) * 0.015;
      const opacity = sp.phaseTimer > 0 ? 0.58 + 0.42 * Math.abs(Math.cos(sp.phaseTimer * Math.PI * 2.5)) : 1.0;

      group.position.set(0, -0.78 + levitateY, 0);
      group.rotation.set(sp.rotX, sp.rotY + (1 - sp.phaseTimer) * (sp.phaseTimer > 0 ? 0.25 : 0), pulseWave * 0.04);
      group.scale.setScalar(0.96);

      rig.allMaterials.forEach((m) => {
        m.opacity = opacity;
      });
      const glow = 1.0 + Math.sin(sp.phaseTimer * Math.PI) * 2.6;
      rig.beaconMats.forEach((m) => {
        m.emissiveIntensity = 2.4 * glow;
      });
      rig.windowMats.forEach((m) => {
        m.emissiveIntensity = 1.6 * (0.9 + glow * 0.5);
      });
      if (lanternLightRef.current) {
        lanternLightRef.current.intensity = 1.2 + Math.sin(sp.phaseTimer * Math.PI) * 3.5;
      }
      return;
    }

    // ── Choreographed Design Spell Warp Sequence (0..1 over ~3.30s) ──
    const p = clamp01(state.progress);

    // Phase 1 (0.00 -> 0.20): Clean drop onto studio floor with subtle spring cushion
    const dropT = clamp01(p / 0.20);
    const dropY = (1 - easeOutBack(dropT, 1.05)) * 1.15;

    // Turn the entrance square to the camera before the latch releases.
    const turn = easeInOutCubic((p - 0.22) / 0.33);
    const open = easeOutCubic((p - 0.53) / 0.25);
    const approach = easeInQuart((p - 0.58) / 0.40);
    const lanternPulse = Math.sin(Math.PI * clamp01((p - 0.23) / 0.34)) ** 2;
    if (rig.west) rig.west.rotation.y = -open * 1.66;
    if (rig.east) rig.east.rotation.y = easeOutCubic((p - 0.56) / 0.25) * 1.66;
    const scale = 0.9 + 5.6 * approach;
    group.position.set(0, dropY - scale * (0.86 - 0.164 * turn), 0);
    group.rotation.set(0.15 * (1 - turn), 0.68 * (1 - turn), 0);
    group.scale.setScalar(scale);

    const lanternBoost = 1.8 + lanternPulse * 3.8;
    rig.beaconMats.forEach((m) => {
      m.emissiveIntensity = lanternBoost;
    });
    rig.windowMats.forEach((m) => {
      m.emissiveIntensity = 1.4 + lanternPulse * 2.2;
    });
    if (lanternLightRef.current) {
      lanternLightRef.current.intensity = 0.08 + lanternPulse * 0.22;
    }

    if (shadowRef) {
      const height = Math.max(0, dropY);
      shadowRef.current.opacity = clamp01(0.95 * (1 - approach) * (1 - height * 0.42));
      shadowRef.current.blur = 2.0 + height * 2.4;
      shadowRef.current.scale = 4.6 + height * 1.4;
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={rig.root} />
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
  shadowRef?: React.MutableRefObject<{ opacity: number; scale: number; blur: number }>;
}> = ({ stateRef, shadowRef }) => {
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
    allMaterials.forEach((m) => {
      if (m.name === 'TimeStoneEmerald' && !emeraldMats.includes(m)) {
        emeraldMats.push(m);
      }
    });

    return { root, allMaterials, irisOuter, irisInner, coreObj, emeraldMats };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach((m) => m.dispose());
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
      rig.emeraldMats.forEach((m) => {
        m.emissiveIntensity = 1.35 + sp.irisOpen * 2.5;
      });
      if (emeraldLightRef.current) {
        emeraldLightRef.current.intensity = 0.65 + sp.irisOpen * 3.0;
      }
      return;
    }

    // ── Choreographed Design Spell Warp Sequence (0..1 over ~3.25s) ──
    const p = clamp01(state.progress);

    // Phase 1 (0.00 -> 0.42): Swings naturally into frame from top cord apex with real damped pendulum decay
    const enterT = clamp01(p / 0.22);
    const dropY = (1 - easeOutCubic(enterT)) * 0.72;
    const focus = easeInOutCubic((p - 0.23) / 0.36);
    const dampedSwing = (1 - focus) * Math.sin(p * Math.PI * 3.4) * Math.exp(-p * 3.6) * 0.32;

    // Smoothly tilts to face camera squarely as iris opens
    const faceCameraYaw = 0.34 * (1 - easeInOutCubic(clamp01((p - 0.10) / 0.32)));

    // Phase 2 (0.22 -> 0.68): Golden iris rings counter-rotate open like a Swiss mechanical timepiece
    const irisT = easeInOutCubic(clamp01((p - 0.22) / 0.44));
    if (rig.irisOuter) {
      rig.irisOuter.rotation.z = irisT * 1.35;
      rig.irisOuter.scale.setScalar(1 + irisT * 0.14);
    }
    if (rig.irisInner) {
      rig.irisInner.rotation.z = -irisT * 1.95;
      rig.irisInner.scale.setScalar(1 + irisT * 0.18);
    }

    // Phase 3 (0.58 -> 1.00): Emerald core blooms + medallion glides slightly forward into the radial ripple
    const bloomT = easeOutCubic(clamp01((p - 0.56) / 0.30));
    // Keep the jewel on the optical axis as the camera pushes through the cage.
    const zoom = 0.78 + 1.12 * focus + 6 * easeInQuart((p - 0.66) / 0.32);
    const exitOpacity = 1 - focus;
    if (rig.coreObj) rig.coreObj.scale.setScalar(1 + bloomT * 0.09);
    rig.emeraldMats.forEach((m) => {
      m.emissiveIntensity = 0.36 + irisT * 0.34 + bloomT ** 4 * 1.4;
    });
    if (emeraldLightRef.current) emeraldLightRef.current.intensity = 0.016 + bloomT * 0.11;
    pivot.position.set(0, dropY + zoom * (1.08 + 0.81 * focus), 0);
    pivot.rotation.set(0, faceCameraYaw, dampedSwing);
    pivot.scale.setScalar(zoom);

    if (shadowRef) {
      shadowRef.current.opacity = clamp01(0.28 * exitOpacity);
      shadowRef.current.blur = 2.8;
      shadowRef.current.scale = 3.8;
    }
  });

  return (
    <group ref={pendulumPivotRef} position={[0, 1.04, 0]}>
      {/* Offset so cord apex (Y=2.05 in GLB) sits right at pendulum pivot origin */}
      <group position={[0, -2.05, 0]}>
        <primitive object={rig.root} />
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

export const VehicleModel3D: React.FC<VehicleModel3DProps> = ({
  method,
  stateRef,
  shadowRef,
}) => {
  if (method === 'delorean') {
    return <DeloreanModel stateRef={stateRef} shadowRef={shadowRef} />;
  }
  if (method === 'tardis') {
    return <TardisModel stateRef={stateRef} shadowRef={shadowRef} />;
  }
  return <TimeStoneModel stateRef={stateRef} shadowRef={shadowRef} />;
};
