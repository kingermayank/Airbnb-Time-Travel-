import { CarShadow } from './CarShadow';
import { LanternTrail } from './LanternTrail';
import { illuminateEmerald } from './emerald';
import { RearThrusters } from './RearThrusters';
import { flight, drive, stoneCamera, ease } from './journey';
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
  headlamp = 0,
}: {
  stateRef: React.MutableRefObject<VehicleAnimationState>;
  beacon?: boolean;
  headlamp?: number;
}) {
  const ref = useRef<THREE.SpriteMaterial>(null);
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    falloff.addColorStop(0, '#fff');
    falloff.addColorStop(0.18, beacon || headlamp ? '#fff2acbd' : '#85ffb3c9');
    falloff.addColorStop(0.44, beacon || headlamp ? '#ffac453d' : '#26ff9338');
    falloff.addColorStop(1, '#fff0');
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [beacon, headlamp]);
  useEffect(() => () => map.dispose(), [map]);
  useFrame(() => {
    const p = stateRef.current.progress;
    if (ref.current)
      ref.current.opacity = stateRef.current.interactive
        ? 0
        : headlamp
          ? 0.56 * ease(p, 0.031, 0.083) * (1 - ease(p, 0.128, 0.219))
          : beacon
            ? 0.47 * flight(p).pulse
            : 0.126 * ease(p, 0.375, 0.603) * (1 - ease(p, 0.619, 0.708));
  });
  const size = headlamp ? 0.454 : beacon ? 0.46 : 0.43;
  return (
    <sprite
      position={
        headlamp ? [headlamp * 0.36, 0.41, 1.233] : beacon ? [0, 1.688, 0] : [0, 0.16, 0.33]
      }
      scale={[size, size, 1]}
    >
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
    // A smoke tint keeps the upholstery one value behind the warm steel.
    // The glass is still transparent when the camera moves through the door.
    for (const mat of allMaterials) {
      if (mat.name === 'Smoked glass') {
        mat.opacity = 0.365;
        mat.color.setRGB(0.051, 0.046, 0.041);
        mat.roughness = 0.34;
      }
      if (mat.name === 'DeloreanSteel') {
        mat.color.setRGB(0.337, 0.284, 0.239);
        mat.roughness = 0.51;
      }
      if (mat.name === 'DeloreanRim') mat.color.multiplyScalar(0.78);
    }
    const segments = allMaterials.flatMap(material => {
      const id = /^Speed_(\d)_(\d)/.exec(material.name);
      return id ? [{ material, digit: Number(id[1]), bit: 1 << Number(id[2]) }] : [];
    });
    const rails = allMaterials.filter(m => m.name === 'Flux bands');
    const brakes = allMaterials.filter(m => m.name === 'DeloreanTaillight');
    const circuits = allMaterials.filter(m => m.name.startsWith('Circuit '));
    // Nest the time circuits in the hatch at rest. When the lights
    // wake, the deck rises so the vents are in position for the latch.
    const deck = root.getObjectByName('Time_machine_equipment');
    const raiseDeck = (t: number) => {
      if (!deck) return;
      deck.scale.set(0.69 + 0.31 * t, 0.27 + 0.73 * t, 0.68 + 0.32 * t);
      deck.position.y = 0.008 + 0.298 * (1 - t);
      deck.position.z = -0.048 * (1 - t);
    };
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
      rails,
      brakes,
      circuits,
      raiseDeck,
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

      // Latching the car turns the charm so the rear deck is inspectable.
      rig.raiseDeck(1 - sp.doorOpen);
      const targetRotY = (state.spellActive ? -2.57 : -0.56) + (state.pointerX ?? 0) * 0.48;
      rig.brakes.forEach(m => (m.emissiveIntensity = state.spellActive ? 0.63 : 0.12));
      rig.rails.forEach(m => (m.emissiveIntensity = 0.035 + sp.headlightBoost * 0.43));
      const targetRotX = (state.spellActive ? 0.29 : 0.06) + (state.pointerY ?? 0) * 0.16;
      sp.rotY += (targetRotY - sp.rotY) * Math.min(1, dt * 6);
      sp.rotX += (targetRotX - sp.rotX) * Math.min(1, dt * 6);

      group.position.set(0, -0.44 + sp.bounceY, 0);
      group.rotation.set(sp.rotX, sp.rotY, 0);
      group.scale.setScalar(0.845 + 0.09 * sp.doorOpen);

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
    const { x, y, z, pitch, yaw, fov, speed, ignition, launch } = drive(p);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(x, y, z);
    cam.rotation.set(pitch, yaw, 0, 'YXZ');
    cam.near = p < 0.62 ? 0.005 : 0.055;
    cam.fov = fov;
    cam.updateProjectionMatrix();
    const latch = ease(p, 0.292, 0.377);
    rig.raiseDeck(ease(p, 0.102, 0.213));
    const wake = ease(p, 0.044, 0.1);
    rig.brakes.forEach(
      m =>
        (m.emissiveIntensity =
          0.14 +
          1.25 * wake * (1 - ease(p, 0.183, 0.24)) +
          1.08 * ease(p, 0.59, 0.678) * (1 - ease(p, 0.742, 0.781)))
    );
    rig.rails.forEach(
      m =>
        (m.emissiveIntensity = 0.03 + 0.52 * wake + 0.17 * Math.sin(53 * p) * wake + 2.4 * ignition)
    );
    rig.circuits.forEach(
      (m, i) => (m.emissiveIntensity = 0.012 + 1.42 * ease(p, 0.264 + i * 0.03, 0.298 + i * 0.03))
    );
    if (rig.leftDoor) rig.leftDoor.rotation.z = rig.leftOpenZ * (1 - ease(p, 0.167, 0.262));
    if (rig.rightDoor) rig.rightDoor.rotation.z = rig.rightOpenZ * (1 - latch);
    const rebound = (t: number) => Math.sin(t * 42) * Math.exp(-13 * t);
    group.position.y =
      (p > 0.374 ? -0.011 * rebound((p - 0.374) * 4.5) : 0) -
      0.024 * ignition +
      0.038 * ease(p, 0.748, 0.772);
    // The wheels continue turning after the display reaches 88.
    const spin = 0.154 * speed + 4.5 * 32 * Math.max(0, p - 0.456) + 29 * launch ** 2;
    rig.wheels.forEach(w => (w.rotation.x = -spin));
    if (rig.speedHand) rig.speedHand.rotation.z = -2.23 + speed * 0.045;
    if (rig.tachHand)
      rig.tachHand.rotation.z = -1.64 + speed * 0.037 + 0.25 * Math.sin(speed * 0.12);
    rig.segments.forEach(({ material, digit, bit }) => {
      const n = digit ? speed % 10 : Math.floor(speed / 10);
      material.emissive.setRGB(1, 0.237, 0.036);
      material.emissiveIntensity = p > 0.302 && DIGITS[n] & bit ? 1.62 : 0;
    });
    const on = ease(p, 0.033, 0.08);
    rig.headlightMats.forEach(m => (m.emissiveIntensity = 0.14 + on * 2.52));
    if (headlightGlowRef.current) headlightGlowRef.current.intensity = 0.18 * on;
  });

  return (
    <>
      {!stateRef.current.interactive && <CarShadow stateRef={stateRef} />}
      <group ref={groupRef}>
        <pointLight
          position={[0.08, 0.716, -0.04]}
          intensity={0.024}
          color="#fff1db"
          distance={0.5}
        />
        <primitive object={rig.root} />
        <LensGlow stateRef={stateRef} headlamp={-1} />
        <LensGlow stateRef={stateRef} headlamp={1} />
        {!stateRef.current.interactive && <RearThrusters stateRef={stateRef} />}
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

// Local reflection of the beacon on the lacquer. A plane just inside the
// rolled roof edge carries the contact shadow and the four vertical glints.
// Project the view into the roof plane so the reflection follows the viewer.
function BeaconReflection({
  stateRef,
}: {
  stateRef: React.MutableRefObject<VehicleAnimationState>;
}) {
  const uniforms = useMemo(() => ({ power: { value: 0 } }), []);
  useFrame(() => {
    uniforms.power.value = stateRef.current.interactive
      ? 0
      : flight(stateRef.current.progress).pulse;
  });
  return (
    <mesh position={[0, 1.565, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.724, 0.724]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vPoint;
          void main(){
            vec2 front=vec2(modelViewMatrix[0].z,modelViewMatrix[1].z);
            front/=max(length(front),.001);
            vPoint=vec2(dot(position.xy,vec2(-front.y,front.x)),dot(position.xy,front));
            gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
          }`}
        fragmentShader={`
          varying vec2 vPoint;
          uniform float power;
          void main(){
            float x=vPoint.x,y=vPoint.y;
            float contact=.55*exp(-pow(max(0.,length(vPoint)-.08)*22.,2.));
            float pool=exp(-x*x*145.-(y-.17)*(y-.17)*61.);
            float ribs=.66+.34*cos(x*173.);
            float shine=(.32+.22*power)*pool*ribs*smoothstep(.07,.11,y)*(1.-smoothstep(.24,.34,y));
            float alpha=contact+shine;
            gl_FragColor=vec4(mix(vec3(.052,.12,.25),vec3(1.,.61,.28),shine/max(alpha,.001)),alpha);
          }`}
      />
    </mesh>
  );
}

/**
 * Articulated Blender 3D TARDIS with warm gold lantern & four-pane window brightening,
 * a resonant lift and a tightening spiral.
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
      // The recessed backing panels sit behind the rails. All four
      // corners are in shade so interpolating their occlusion over the
      // entire panel would black out the centre.
      if (
        mat instanceof THREE.MeshPhysicalMaterial &&
        (mat.name.startsWith('TardisBlue') || mat.name === 'Satin roof')
      ) {
        mat.clearcoatRoughness = 0.226;
        mat.clearcoat = 0.32;
        mat.specularIntensity = 0.48;
      }
      if (mat.name === 'Recessed enamel') {
        mat.color.setRGB(0.041, 0.091, 0.212);
        mat.roughness = 0.45;
      }
      if (mat.name === 'TardisBlueDark') {
        mat.roughness = 0.53;
        mat.vertexColors = false;
        mat.color.setRGB(0.025, 0.055, 0.15);
      }
      if (mat.name === 'TardisBlue') {
        mat.color.setRGB(0.051, 0.111, 0.244);
        mat.roughness = 0.335;
      }
      if (mat.name === 'Satin roof') {
        mat.color.setRGB(0.039, 0.11, 0.298);
        mat.roughness = 0.372;
        mat.metalness = 0.26;
      }
      if (mat.name === 'TardisSignFront' || mat.name === 'TardisSignSide')
        mat.emissiveIntensity = 1.01;
      if (mat.name === 'TardisGold') mat.metalness = 0.86;
      if (mat.name === 'TardisWindowGlow') {
        // The four lights share a single pane behind the blue crossbars.
        // Keep the centre of each quarter creamy and the perimeter amber.
        mat.onBeforeCompile = shader => {
          shader.vertexShader =
            'varying vec2 glassPoint;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\n glassPoint = position.xy;'
            );
          shader.fragmentShader =
            'varying vec2 glassPoint;\n' +
            shader.fragmentShader.replace(
              '#include <emissivemap_fragment>',
              `#include <emissivemap_fragment>
            vec2 uvGlass = abs(glassPoint) / vec2(0.14, 0.131);
            vec2 border = 1. - smoothstep(vec2(0.67), vec2(1.04), uvGlass);
            float hot = border.x * border.y;
            totalEmissiveRadiance *= mix(vec3(.48,.34,.19),vec3(1.,1.,1.),hot);
            diffuseColor.rgb *= mix(.35,1.,hot);`
            );
        };
        mat.emissive.setRGB(1, 0.475, 0.084);
        mat.color.setRGB(0.96, 0.51, 0.079);
      }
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
        sp.rotY + 0.25 * Math.sin(Math.PI * sp.phaseTimer),
        pulseWave * 0.04
      );
      group.scale.setScalar(0.96);

      rig.allMaterials.forEach(m => {
        m.opacity = opacity;
      });
      const glow = 1.0 + Math.sin(sp.phaseTimer * Math.PI) * 2.6;
      rig.beaconMats.forEach(m => {
        m.emissiveIntensity = 1.37 * glow;
      });
      rig.windowMats.forEach(m => {
        m.emissiveIntensity = 1.03 * (0.9 + glow * 0.36);
      });
      if (lanternLightRef.current) {
        lanternLightRef.current.intensity = 0.046 + Math.sin(sp.phaseTimer * Math.PI) * 0.23;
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
    const lanternBoost = 1.47 + lanternPulse * 4.3;
    rig.beaconMats.forEach(m => {
      m.emissiveIntensity = lanternBoost;
    });
    rig.windowMats.forEach(m => {
      m.emissiveIntensity = 1.49 + lanternPulse * 1.73;
    });
    if (lanternLightRef.current) {
      lanternLightRef.current.intensity = 0.019 + lanternPulse * 0.25;
    }
  });

  return (
    <>
      {!stateRef.current.interactive && <LanternTrail stateRef={stateRef} />}
      <group ref={groupRef}>
        <primitive object={rig.root} />
        <BeaconReflection stateRef={stateRef} />
        <LensGlow stateRef={stateRef} beacon />
        <directionalLight position={[1.5, 0.33, 4.3]} intensity={1.29} color="#fff7ee" />
        <pointLight
          ref={lanternLightRef}
          position={[0, 1.72, 0]}
          color="#ffcf6e"
          intensity={1.2}
          distance={4.2}
          decay={2}
        />
      </group>
    </>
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
    const time = { value: 0 };
    const irisOuter = root.getObjectByName('IrisRingOuter') ?? null;
    const irisInner = root.getObjectByName('IrisRingInner') ?? null;
    for (const mat of allMaterials) {
      if (mat.name === 'TimeStoneEmerald' && !stateRef.current.interactive)
        illuminateEmerald(mat, time);
      if (mat.name === 'CordBlack') mat.color.setRGB(0.033, 0.027, 0.023);
      if (mat.name === 'CordRed') mat.color.setRGB(0.515, 0.043, 0.015);
      if (mat.name === 'AgamottoGold' || mat.name === 'Burnished edges') {
        mat.metalness -= 0.14;
        mat.roughness += 0.055;
        mat.color.multiplyScalar(1.13);
      }
    }
    const leaves = [0, 1, 2, 3].map(i => root.getObjectByName('IrisLeaf' + i));
    const coreObj = root.getObjectByName('TimeStoneCore') ?? null;

    function open(t: number) {
      // Open the higher pair first so the lobes clear one another.
      leaves.forEach((leaf, i) => {
        if (!leaf) return;
        const progress = i % 2 ? ease(t, 0.29, 0.96) : ease(t, 0.12, 0.79);
        // The long diagonal spans almost a diameter. Its two shoes follow
        // the circular groove as the hinge lifts, clearing the whole gem.
        if (i === 1) {
          const offset = 0.088 * progress;
          const halfChord = Math.sqrt(0.21 ** 2 - (0.014 + offset) ** 2);
          leaf.position.set(0.21 - halfChord, offset, 0.032 * Math.sin(Math.PI * progress));
          leaf.scale.x = halfChord / 0.21;
        }
        leaf.rotation.x = -1.32 * progress;
      });
      if (irisOuter) irisOuter.rotation.z = -t * 1.25;
      if (irisInner) irisInner.rotation.z = t * 0.79;
      if (coreObj) coreObj.position.z = 0.013 * ease(t, 0.55, 1);
    }
    return {
      root,
      allMaterials,
      open,
      time,
      emeraldMats: allMaterials.filter(m => m.name === 'TimeStoneEmerald'),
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

      rig.open(sp.irisOpen);
      rig.emeraldMats.forEach(m => {
        m.emissiveIntensity = 0.24 + sp.irisOpen * 0.68;
      });
      if (emeraldLightRef.current) {
        emeraldLightRef.current.intensity = 0.001 + sp.irisOpen * 0.028;
      }
      return;
    }

    const p = clamp01(state.progress);

    rig.time.value = p;
    // Swing from the cord apex, then rack in on the jewel.
    const enterT = clamp01(p / 0.16);
    const dropY = (1 - easeOutCubic(enterT)) * 0.065;
    const focus = ease(p, 0.137, 0.443);
    const dampedSwing = (1 - focus) * Math.sin(p * Math.PI * 5.48) * Math.exp(-p * 4.6) * 0.187;

    // Smoothly tilts to face camera squarely as iris opens
    const faceCameraYaw =
      0.27 * Math.sin(p * 11) * (1 - easeInOutCubic(clamp01((p - 0.19) / 0.41)));

    const irisT = ease(p, 0.222, 0.593);
    rig.open(irisT);
    const bloomT = ease(p, 0.333, 0.573);
    clockState.camera.position.z = stoneCamera(p);
    rig.emeraldMats.forEach(m => {
      m.emissiveIntensity = 0.34 + 0.62 * bloomT + 0.21 * Math.sin(26 * p) * bloomT;
    });
    if (emeraldLightRef.current) emeraldLightRef.current.intensity = 0.001 + 0.006 * bloomT;
    pivot.position.set(0, dropY + 1.08 + 0.81 * focus, 0);
    const twist = -0.154 * Math.sin(Math.PI * ease(p, 0.264, 0.723));
    pivot.rotation.set(0, faceCameraYaw, dampedSwing + twist);
    // Keep the jewel centred while the cord follows the last fraction of its swing.
    pivot.position.x = -Math.sin(twist) * 1.89;
    pivot.position.y -= (1 - Math.cos(twist)) * 1.89;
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
