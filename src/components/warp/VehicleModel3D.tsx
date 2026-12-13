import { CarShadow } from './CarShadow';
import { LanternTrail } from './LanternTrail';
import { illuminateEmerald } from './emerald';
import { RearThrusters } from './RearThrusters';
import { flight, drive, stoneCamera, ease, BEACON_Y, BEACON_FLARE, BOX_PIVOT } from './journey';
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
    falloff.addColorStop(0.18, beacon ? '#c9f4ffdc' : headlamp ? '#fff2acbd' : '#85ffb3c9');
    falloff.addColorStop(0.44, beacon ? '#469bff67' : headlamp ? '#ffac453d' : '#26ff9338');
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
      ref.current.opacity = headlamp
        ? 0.56 * ease(p, 0.031, 0.083) * (1 - ease(p, 0.128, 0.219))
        : beacon
          ? 0.769 * BEACON_FLARE * flight(p).pulse
          : 0.088 * ease(p, 0.375, 0.548) * (1 - ease(p, 0.549, 0.617));
  });
  const size = headlamp ? 0.454 : beacon ? 0.657 : 0.43;
  return (
    <sprite
      position={
        headlamp ? [headlamp * 0.36, 0.41, 1.233] : beacon ? [0, BEACON_Y, 0] : [0, 0.16, 0.33]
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

// Keep animated materials isolated from the GLTF loader's shared cache.
function cloneSceneWithMaterials(source: THREE.Object3D) {
  const root = source.clone(true);
  const allMaterials: THREE.MeshStandardMaterial[] = [];

  root.traverse(obj => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const prepare = (m: THREE.Material) => {
        const cloned = m.clone() as THREE.MeshStandardMaterial;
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

const DeloreanModel: React.FC<{
  stateRef: React.MutableRefObject<VehicleAnimationState>;
}> = ({ stateRef }) => {
  const gltf = useGLTF(VEHICLE_MODEL_PATHS.delorean);
  const groupRef = useRef<THREE.Group>(null);
  const headlightGlowRef = useRef<THREE.PointLight>(null);

  const rig = useMemo(() => {
    const { root, allMaterials } = cloneSceneWithMaterials(gltf.scene);
    // A smoke tint keeps the upholstery one value behind the warm steel.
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
    const shutters = ['L', 'R'].flatMap((side, index) =>
      Array.from({ length: 4 }, (_, row) => ({
        joint: root.getObjectByName('Shutter' + side + row),
        start: 0.473 + 0.017 * (3 - row) + index * 0.008,
      }))
    );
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
      .filter((o): o is THREE.Object3D => Boolean(o))
      .map(wheel => ({ wheel, axle: wheel.position.y }));

    const headlightMats = allMaterials.filter(m => m.name === 'DeloreanHeadlight');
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
      shutters,
    };
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach(m => m.dispose());
    };
  }, [rig]);

  useFrame(({ camera }) => {
    const group = groupRef.current;
    if (!group) return;
    const p = stateRef.current.progress;
    const { x, y, z, pitch, yaw, fov, ignition, distance } = drive(p);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(x, y, z);
    cam.rotation.set(pitch, yaw, 0, 'YXZ');
    cam.near = 0.1;
    cam.fov = fov;
    cam.updateProjectionMatrix();
    rig.raiseDeck(ease(p, 0.077, 0.264));
    const wake = ease(p, 0.044, 0.1);
    rig.brakes.forEach(m => {
      m.emissiveIntensity = 0.14 + 1.21 * wake * (1 - ease(p, 0.639, 0.697));
    });
    rig.rails.forEach(m => {
      m.emissiveIntensity = 0.03 + 0.23 * wake + 1.94 * ignition;
    });
    rig.circuits.forEach((m, i) => {
      m.emissiveIntensity = 0.012 + 1.42 * ease(p, 0.06 + i * 0.02, 0.11 + i * 0.02);
    });
    const rebound = (start: number) => {
      const t = Math.max(0, p - start) * 3;
      return Math.sin(t * 37) * Math.exp(-13 * t);
    };
    const door = (end: number) => 1 - ease(p, end - 0.163, end) + 0.021 * rebound(end);
    if (rig.leftDoor) rig.leftDoor.rotation.z = rig.leftOpenZ * door(0.18);
    if (rig.rightDoor) rig.rightDoor.rotation.z = rig.rightOpenZ * door(0.222);
    // The fins peel open top to bottom, then settle against their stops.
    for (const { joint, start } of rig.shutters) {
      if (joint)
        joint.rotation.x = 1.61 * ease(p, start, start + 0.077) + 0.092 * rebound(start + 0.077);
    }
    group.position.y =
      -0.012 * rebound(0.18) -
      0.017 * rebound(0.222) -
      0.018 * ignition +
      0.028 * ease(p, 0.699, 0.746);
    group.rotation.x = -0.025 * ignition + 0.027 * ease(p, 0.725, 0.78);
    // The suspension can compress without driving the tyres through the
    // contact plane. Undo chassis pitch at each axle, then roll by distance.
    const tilt = group.rotation.x;
    for (const { wheel, axle } of rig.wheels) {
      wheel.position.y =
        (axle - group.position.y + Math.sin(tilt) * wheel.position.z) / Math.cos(tilt);
      wheel.rotation.x = -tilt - distance / 0.235;
    }
    const on = ease(p, 0.033, 0.08);
    rig.headlightMats.forEach(m => (m.emissiveIntensity = 0.14 + on * 2.52));
    if (headlightGlowRef.current) headlightGlowRef.current.intensity = 0.18 * on;
  });

  return (
    <>
      <CarShadow stateRef={stateRef} />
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
        <RearThrusters stateRef={stateRef} />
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
    uniforms.power.value = BEACON_FLARE * flight(stateRef.current.progress).pulse;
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
            float shine=(.27+.31*power)*pool*ribs*smoothstep(.07,.11,y)*(1.-smoothstep(.24,.34,y));
            float alpha=contact+shine;
            gl_FragColor=vec4(mix(vec3(.052,.12,.25),mix(vec3(1.,.61,.28),vec3(.51,.88,1.),power),shine/max(alpha,.001)),alpha);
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

  const rig = useMemo(() => {
    const { root, allMaterials } = cloneSceneWithMaterials(gltf.scene);
    const beaconMats: THREE.MeshStandardMaterial[] = [];
    const windowMats: THREE.MeshStandardMaterial[] = [];

    allMaterials.forEach(mat => {
      // The recessed backing panels sit behind the rails. All four
      // corners are in shade so interpolating their occlusion over the
      // entire panel would black out the centre.
      if (
        mat instanceof THREE.MeshPhysicalMaterial &&
        (mat.name.startsWith('TardisBlue') ||
          mat.name === 'Satin roof' ||
          mat.name === 'Recessed enamel')
      ) {
        mat.clearcoatRoughness = 0.382;
        mat.clearcoat = 0.192;
        mat.specularIntensity = 0.42;
      }
      if (mat.name === 'Recessed enamel') {
        mat.color.setRGB(0.041, 0.091, 0.212);
        mat.roughness = 0.53;
      }
      if (mat.name === 'TardisBlueDark') {
        mat.roughness = 0.53;
        mat.vertexColors = false;
        mat.color.setRGB(0.025, 0.055, 0.15);
      }
      if (mat.name === 'TardisBlue') {
        mat.color.setRGB(0.051, 0.111, 0.244);
        mat.roughness = 0.38;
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
        mat.roughness = 0.466;
        if (mat instanceof THREE.MeshPhysicalMaterial) mat.clearcoatRoughness = 0.45;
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
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach(m => m.dispose());
    };
  }, [rig]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const p = stateRef.current.progress;
    const { x, y, z, pitch, yaw, bank, size, pulse: lanternPulse } = flight(p);
    // Rotate about the centre of mass, not the bottom of the plinth.
    group.rotation.set(pitch, yaw, bank, 'ZXY');
    group.scale.setScalar(size);
    group.position.set(0, -BOX_PIVOT * size, 0).applyEuler(group.rotation);
    group.position.x += x;
    group.position.y += y;
    group.position.z += z;
    const flare = BEACON_FLARE * lanternPulse;
    const lanternBoost = 1.47 + flare * 4.3;
    const white = BEACON_FLARE * ease(p, 0.037, 0.118);
    rig.beaconMats.forEach(m => {
      m.emissive.setRGB(1 - white * 0.865, 0.48 + white * 0.198, 0.08 + white * 0.92);
      m.emissiveIntensity = lanternBoost;
    });
    rig.windowMats.forEach(m => {
      m.emissiveIntensity = 1.49 + lanternPulse * 0.7;
    });
    if (lanternLightRef.current) {
      lanternLightRef.current.intensity = (0.015 + flare * 0.127) * size ** 2;
    }
  });

  return (
    <>
      <LanternTrail stateRef={stateRef} />
      <group ref={groupRef}>
        <primitive object={rig.root} />
        <BeaconReflection stateRef={stateRef} />
        <LensGlow stateRef={stateRef} beacon />
        <directionalLight position={[1.5, 0.33, 4.3]} intensity={1.06} color="#fff7ee" />
        <pointLight
          ref={lanternLightRef}
          position={[0, BEACON_Y, 0]}
          color="#92dfff"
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

  const rig = useMemo(() => {
    const { root, allMaterials } = cloneSceneWithMaterials(gltf.scene);
    const time = { value: 0 };
    const irisOuter = root.getObjectByName('IrisRingOuter') ?? null;
    const irisInner = root.getObjectByName('IrisRingInner') ?? null;
    for (const mat of allMaterials) {
      if (mat.name === 'TimeStoneEmerald') illuminateEmerald(mat, time);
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
  }, [gltf.scene]);

  useEffect(() => {
    return () => {
      rig.allMaterials.forEach(m => m.dispose());
    };
  }, [rig]);

  useFrame(({ camera }) => {
    const pivot = pendulumPivotRef.current;
    if (!pivot) return;
    const p = stateRef.current.progress;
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
    camera.position.z = stoneCamera(p);
    rig.emeraldMats.forEach(m => {
      m.emissiveIntensity = 0.34 + 0.41 * bloomT + 0.105 * Math.sin(26 * p) * bloomT;
    });
    if (emeraldLightRef.current) emeraldLightRef.current.intensity = 0.001 + 0.043 * bloomT ** 2;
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
