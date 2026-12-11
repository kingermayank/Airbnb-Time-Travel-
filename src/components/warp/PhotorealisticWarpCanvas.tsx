/**
 * Photorealistic 3-Act WebGL Cinema & Living 3D Depth World Engine.
 *
 * ZERO primitive boxes, wireframe grids, or cartoon shapes.
 * Renders real high-resolution photography paired with real Depth Anything V2 neural
 * depth maps across a single unbroken IMAX camera take:
 *
 *  - Act I  (0.00 -> 0.54): Photorealistic 3D-displaced Vehicle Departure scene
 *                           (DeLorean cockpit, TARDIS doorway threshold, or Eye of Agamotto sanctum)
 *  - Act II (0.44 -> 0.78): Custom GLSL Optical Spacetime Breach
 *                           (88 MPH anamorphic lensing shockwave / TARDIS refractive phase waves /
 *                            Time Stone beveled glass Mirror-Dimension refraction of the real photo)
 *  - Act III (0.72 -> 1.00+): The booked listing's EXACT photograph transformed into a living,
 *                           interactive 3D depth-reconstructed world with POM parallax, Sobel 3D
 *                           normal relighting, depth-accurate fog, bokeh DoF, and era atmospheres.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { EraWorldProfile } from '../../lib/era-worlds';
import type { TeleportationMethodId } from './types';

export interface PhotorealisticWarpCanvasProps {
  method: TeleportationMethodId;
  listingImage: string;
  listingDepthMap: string;
  eraProfile: EraWorldProfile;
  /** 0 -> 1 during warp transit; holds at 1 once arrived in the living 3D world */
  warpProgressRef: React.MutableRefObject<number>;
  /** True once the arrival world is interactive */
  isArrived: boolean;
  /** Normalized interactive camera target offset (-1..1, -1..1) from pointer/drag or hotspot focus */
  lookTargetRef: React.MutableRefObject<{ x: number; y: number }>;
  /** Dolly zoom offset (0 = default cinema framing, 1 = close inspection) */
  zoomTargetRef: React.MutableRefObject<number>;
  /** Trigger brief extraction glitch visual (0..1) when Emergency Extraction fires */
  extractionGlitchRef: React.MutableRefObject<number>;
}

const VEHICLE_ASSETS: Record<TeleportationMethodId, { image: string; depth: string }> = {
  delorean: {
    image: '/warp-media/delorean-cockpit.jpg',
    depth: '/depth/warp-delorean-cockpit.png',
  },
  tardis: {
    image: '/warp-media/tardis-threshold.jpg',
    depth: '/depth/warp-tardis-threshold.png',
  },
  'time-stone': {
    image: '/warp-media/timestone-sanctum.jpg',
    depth: '/depth/warp-timestone-sanctum.png',
  },
};

function atmosphereToIndex(kind: EraWorldProfile['atmosphere']): number {
  switch (kind) {
    case 'atlantis-caustics':
      return 1;
    case 'tokyo-neon-rain':
      return 2;
    case 'lascaux-fire':
    case 'persia-embers':
      return 3;
    case 'area51-searchlight':
      return 4;
    case 'pandora-spores':
      return 5;
    case 'titanic-mist':
    case 'berlin-snow':
    case 'bermuda-anomaly':
      return 6;
    default:
      // mars-dust, golden-marble, egypt-sunbeams, lunar-earthlight, federation-clean, manhattan-amber
      return 0;
  }
}

function methodToIndex(method: TeleportationMethodId): number {
  if (method === 'delorean') return 0;
  if (method === 'tardis') return 1;
  return 2;
}

/**
 * Vertex shader: gently sculpts the dense plane into real 3D relief using the active
 * Depth Anything V2 map (blending smoothly from vehicle depth -> destination listing depth).
 */
const STAGE_VERTEX_SHADER = `
  uniform sampler2D uVehicleDepth;
  uniform sampler2D uWorldDepth;
  uniform float uBlend;
  uniform float uDepthScale;
  uniform float uCurvature;

  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vUv = uv;

    // Sample smooth neural depth (white = close foreground, black = far horizon)
    float dVeh = texture2D(uVehicleDepth, uv).r;
    float dWld = texture2D(uWorldDepth, uv).r;
    float depth = mix(dVeh, dWld, uBlend);
    vDepth = depth;

    vec3 pos = position;
    // Gentle cinema curved-screen wrap + real Z relief from Depth Anything V2
    float radial = dot(uv - 0.5, uv - 0.5);
    pos.z += (depth - 0.45) * uDepthScale - radial * uCurvature;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

/**
 * Fragment shader: Cinema-grade photorealistic 3D depth reconstruction, Sobel normal relighting,
 * optical gravitational lensing / Mirror-Dimension glass breach, bokeh DoF, and era atmospheres.
 */
const STAGE_FRAGMENT_SHADER = `
  uniform sampler2D uVehicleMap;
  uniform sampler2D uVehicleDepth;
  uniform sampler2D uWorldMap;
  uniform sampler2D uWorldDepth;

  uniform float uTime;
  uniform float uWarp;          // 0 -> 1 across transit, stays 1 when arrived
  uniform float uBlend;         // 0 = vehicle world, 1 = destination world
  uniform float uMethod;        // 0 = delorean, 1 = tardis, 2 = time-stone
  uniform float uAtmosphere;    // 0..6 era shader profile
  uniform float uBreach;        // 0 -> 1 -> 0 peak optical breach intensity
  uniform float uFocusBlur;     // 0..1 cinematic bokeh rack focus
  uniform float uExtraction;    // 0..1 emergency extraction glitch
  uniform vec2 uParallax;       // smooth camera look offset (-1..1)
  uniform vec3 uLightColor;     // era directional key light
  uniform vec3 uFogColor;       // era depth haze color
  uniform float uFogDensity;

  varying vec2 vUv;
  varying float vDepth;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // Dual-layer Voronoi-like underwater solar caustics
  float caustics(vec2 uv, float t) {
    vec2 p = uv * 8.5;
    float c1 = sin(p.x * 1.4 + t * 1.3 + sin(p.y * 1.6 - t * 0.9));
    float c2 = cos(p.y * 1.7 - t * 1.1 + cos(p.x * 1.3 + t * 1.2));
    float v = 1.0 - abs(c1 * c2);
    return pow(clamp(v, 0.0, 1.0), 4.5);
  }

  // Depth-aware Parallax Occlusion Mapping (clean foreground separation without mesh tears)
  vec2 parallaxUv(sampler2D depthTex, vec2 uv, vec2 shift, float strength) {
    float d0 = texture2D(depthTex, uv).r;
    // Two-pass iterative refinement gives crisp silhouette occlusion
    vec2 uv1 = clamp(uv - shift * (d0 - 0.45) * strength, 0.004, 0.996);
    float d1 = texture2D(depthTex, uv1).r;
    float dAvg = mix(d0, d1, 0.65);
    return clamp(uv - shift * (dAvg - 0.45) * strength, 0.004, 0.996);
  }

  // Compute 3D surface normal from Depth Anything V2 map via Sobel-like gradient
  vec3 depthNormal(sampler2D depthTex, vec2 uv, float strength) {
    vec2 texel = vec2(1.0 / 512.0, 1.0 / 320.0);
    float dL = texture2D(depthTex, clamp(uv - vec2(texel.x, 0.0), 0.002, 0.998)).r;
    float dR = texture2D(depthTex, clamp(uv + vec2(texel.x, 0.0), 0.002, 0.998)).r;
    float dD = texture2D(depthTex, clamp(uv - vec2(0.0, texel.y), 0.002, 0.998)).r;
    float dU = texture2D(depthTex, clamp(uv + vec2(0.0, texel.y), 0.002, 0.998)).r;
    return normalize(vec3((dL - dR) * strength, (dD - dU) * strength, 1.0));
  }

  // Cinematic 5-tap bokeh depth-of-field blur weighted by focal plane distance
  vec3 sampleCinemaColor(sampler2D colorTex, vec2 uv, float blurRadius, float chroma) {
    vec3 center = texture2D(colorTex, uv).rgb;
    if (blurRadius < 0.0005 && chroma < 0.0004) return center;

    vec2 dir = uv - 0.5;
    vec3 col;
    col.r = texture2D(colorTex, clamp(uv + dir * chroma, 0.002, 0.998)).r;
    col.g = center.g;
    col.b = texture2D(colorTex, clamp(uv - dir * chroma, 0.002, 0.998)).b;

    if (blurRadius >= 0.0005) {
      vec3 acc = col * 0.34;
      acc += texture2D(colorTex, clamp(uv + vec2(blurRadius, blurRadius * 0.6), 0.002, 0.998)).rgb * 0.165;
      acc += texture2D(colorTex, clamp(uv + vec2(-blurRadius, blurRadius * 0.6), 0.002, 0.998)).rgb * 0.165;
      acc += texture2D(colorTex, clamp(uv + vec2(blurRadius, -blurRadius * 0.6), 0.002, 0.998)).rgb * 0.165;
      acc += texture2D(colorTex, clamp(uv + vec2(-blurRadius, -blurRadius * 0.6), 0.002, 0.998)).rgb * 0.165;
      col = acc;
    }
    return col;
  }

  // Render Act I: Photorealistic Vehicle Departure scene with true depth + live cinema lighting
  vec3 renderVehicleStage(vec2 uv) {
    vec2 centered = uv - 0.5;
    float dist = length(centered);
    float angle = atan(centered.y, centered.x);

    // Optical distortion specific to each machine
    vec2 vehUv = uv;
    float radialBlur = 0.0;
    float chroma = 0.001 + uBreach * 0.022;

    if (uMethod < 0.5) {
      // DeLorean: speed-tunnel pull toward horizon lightning + subtle rain-glass vibration
      float accel = smoothstep(0.08, 0.54, uWarp);
      vec2 horizonFocus = uv - vec2(0.62, 0.62);
      vehUv = uv - horizonFocus * (accel * 0.16 + uBreach * 0.28);
      radialBlur = accel * 0.006 + uBreach * 0.018;
    } else if (uMethod < 1.5) {
      // TARDIS: walk straight through the open wooden doors into swirling nebula
      float depthAtUv = texture2D(uVehicleDepth, uv).r;
      // Rotate strictly the deep nebula inside the open doorway (never pulling wooden door edges!)
      float centerWindow = smoothstep(0.19, 0.09, abs(uv.x - 0.5));
      float portalMask = smoothstep(0.12, 0.02, depthAtUv) * centerWindow;
      float swirl = (uTime * 0.42 + uBreach * 1.8) * portalMask * (1.0 - dist);
      float cs = cos(swirl);
      float sn = sin(swirl);
      vec2 rotCentered = vec2(centered.x * cs - centered.y * sn, centered.x * sn + centered.y * cs);
      vehUv = mix(uv, rotCentered + 0.5, portalMask * 0.65);
      // 3-pulse refractive phase ripple across the entire lens
      float phaseWave = sin(dist * 18.0 - uTime * 7.5) * 0.012 * uBreach;
      vehUv += normalize(centered + 0.0001) * phaseWave;
      radialBlur = uBreach * 0.012;
    } else {
      // Time Stone: push into the glowing emerald Eye of Agamotto + optical prism refraction
      float pulse = smoothstep(0.10, 0.55, uWarp);
      vehUv = (uv - 0.5) * (1.0 - pulse * 0.18 - uBreach * 0.24) + 0.5;
      float prismRipple = sin(angle * 6.0 + uTime * 3.0) * 0.014 * uBreach;
      vehUv += vec2(cos(angle), sin(angle)) * prismRipple;
      radialBlur = uBreach * 0.014;
    }

    vec2 pUv = parallaxUv(uVehicleDepth, clamp(vehUv, 0.004, 0.996), uParallax * 0.7, 0.042);
    vec3 col = sampleCinemaColor(uVehicleMap, pUv, radialBlur, chroma);
    float d = texture2D(uVehicleDepth, pUv).r;
    vec3 nrm = depthNormal(uVehicleDepth, pUv, 3.2);

    // Dynamic cinema relighting across the real 3D vehicle normals
    if (uMethod < 0.5) {
      // DeLorean: electric lightning bursts flashing off the wet dashboard & hood normals
      float stormFlash = pow(sin(uTime * 11.5) * 0.5 + 0.5, 6.0) * smoothstep(0.16, 0.55, uWarp);
      vec3 lightDir = normalize(vec3(0.3, 0.45, 0.84));
      float ndl = max(dot(nrm, lightDir), 0.0);
      col += vec3(0.45, 0.78, 1.0) * ndl * (0.14 + stormFlash * 0.85) * (0.4 + d * 0.8);
      // Horizontal anamorphic blue lens flare ripping from the horizon at 88 MPH
      float flareY = exp(-pow((uv.y - 0.62) * 26.0, 2.0));
      float flareX = exp(-pow((uv.x - 0.62) * 1.9, 2.0));
      col += vec3(0.55, 0.88, 1.0) * flareY * flareX * (0.25 + uBreach * 2.4);
    } else if (uMethod < 1.5) {
      // TARDIS: pulsing cerulean-gold nebula spill illuminating the real wooden door frames
      float vworp = 0.5 + 0.5 * sin(uTime * 4.2);
      vec3 lightDir = normalize(vec3(0.0, 0.1, 0.95));
      float ndl = max(dot(nrm, lightDir), 0.0);
      vec3 glowCol = mix(vec3(0.28, 0.62, 1.0), vec3(1.0, 0.78, 0.38), vworp);
      col += glowCol * ndl * (0.12 + vworp * 0.25 + uBreach * 0.65);
    } else {
      // Time Stone: emerald god-ray bloom & orbiting gold specular across bronze relic
      vec3 lightDir = normalize(vec3(cos(uTime * 1.6) * 0.55, sin(uTime * 1.3) * 0.45, 0.7));
      float ndl = max(dot(nrm, lightDir), 0.0);
      float spec = pow(ndl, 10.0);
      col += vec3(0.18, 0.92, 0.58) * (ndl * 0.22 + spec * 0.45);
      // Central emerald core glow intensifying into the Mirror Dimension breach
      float coreGlow = exp(-dist * dist * 16.0);
      col += vec3(0.24, 1.0, 0.66) * coreGlow * (0.22 + uBreach * 1.85);
    }

    return col;
  }

  // Render Act III: Destination Listing's EXACT photo transformed into a living 3D world
  vec3 renderDestinationWorld(vec2 uv) {
    vec2 centered = uv - 0.5;
    float dist = length(centered);
    float angle = atan(centered.y, centered.x);

    vec2 wUv = uv;
    float breachChroma = uBreach * 0.018;

    // During Act II -> Act III breach, apply machine-specific optical arrival distortion
    if (uBreach > 0.005) {
      if (uMethod < 0.5) {
        // DeLorean: gravitational Einstein-ring expansion settling cleanly flat
        float ring = exp(-pow((dist - (0.75 - uBreach * 0.45)) * 6.5, 2.0));
        wUv = uv - normalize(centered + 0.0001) * ring * 0.08 * uBreach;
      } else if (uMethod < 1.5) {
        // TARDIS: gentle rotational phase lock
        float twist = uBreach * 0.55 * (1.0 - dist * 0.7);
        float cs = cos(twist);
        float sn = sin(twist);
        wUv = vec2(centered.x * cs - centered.y * sn, centered.x * sn + centered.y * cs) + 0.5;
      } else {
        // Time Stone: authentic beveled Mirror-Dimension glass facets unfolding into the real photo
        float facetAngle = floor((angle + 3.1415926) / 0.5236) * 0.5236;
        vec2 facetShift = vec2(cos(facetAngle), sin(facetAngle)) * 0.09 * uBreach;
        float glassBand = abs(fract(dist * 5.0 - uTime * 0.4) - 0.5);
        wUv = uv + facetShift * smoothstep(0.08, 0.45, glassBand);
      }
    }

    // Real Depth-Anything-V2 Parallax Occlusion Mapping (gives true foreground/background separation!)
    vec2 pUv = parallaxUv(uWorldDepth, clamp(wUv, 0.004, 0.996), uParallax, 0.052);
    float depth = texture2D(uWorldDepth, pUv).r;

    // Cinematic Depth-of-Field: blur scales with distance from focus plane (~0.52)
    float focalDist = abs(depth - 0.54);
    float dofBlur = uFocusBlur * 0.011 + focalDist * 0.0018 * (0.4 + uFocusBlur * 2.5);
    vec3 baseCol = sampleCinemaColor(uWorldMap, pUv, dofBlur, breachChroma + 0.0008);

    // Reconstruct true 3D surface normals from Depth Anything V2 map
    vec3 normal = depthNormal(uWorldDepth, pUv, 3.8);

    // Slowly breathing cinema key light sweeping softly across the 3D scene
    vec3 lightDir = normalize(vec3(
      sin(uTime * 0.28) * 0.45 + uParallax.x * 0.35,
      0.42 + cos(uTime * 0.22) * 0.14 - uParallax.y * 0.2,
      0.82
    ));
    float ndl = max(dot(normal, lightDir), 0.0);
    // Subtle Fresnel rim highlight along 3D depth edges
    float rim = pow(1.0 - clamp(normal.z, 0.0, 1.0), 2.4);

    // Physically tasteful dynamic relighting (enhances photographic depth without washing out photo)
    vec3 litCol = baseCol * (0.94 + ndl * 0.14) + uLightColor * rim * 0.095;

    // Real depth-accurate atmospheric perspective (farther pixels gather natural era haze)
    float farFactor = pow(1.0 - depth, 1.65);
    litCol = mix(litCol, mix(litCol, uFogColor, 0.65), farFactor * uFogDensity);

    // Era-specific photorealistic optical & lighting FX
    if (uAtmosphere > 0.5 && uAtmosphere < 1.5) {
      // 1: Atlantis — animated underwater solar caustic light patterns across 3D surfaces
      float c = caustics(pUv + vec2(0.0, depth * 0.12), uTime * 0.85);
      float upwardMask = smoothstep(-0.2, 0.7, normal.y + 0.35);
      litCol += vec3(0.42, 0.90, 1.0) * c * upwardMask * (0.14 + depth * 0.18);
    } else if (uAtmosphere > 1.5 && uAtmosphere < 2.5) {
      // 2: Parallel Tokyo — diagonal neon rain streaks + wet glass specular shimmer
      vec2 rainUv = vec2(pUv.x * 32.0 + pUv.y * 5.0, pUv.y * 7.5 - uTime * 4.8);
      float streak = smoothstep(0.94, 1.0, noise2D(rainUv)) * smoothstep(0.1, 0.8, depth);
      vec3 neon = mix(vec3(0.25, 0.88, 1.0), vec3(1.0, 0.32, 0.72), smoothstep(0.3, 0.7, pUv.x));
      litCol += neon * streak * 0.38;
      litCol += neon * rim * 0.10;
    } else if (uAtmosphere > 2.5 && uAtmosphere < 3.5) {
      // 3: Lascaux / Persia — warm organic flickering hearth / torch bounce light
      float flicker = 0.78 + 0.22 * sin(uTime * 7.3) * cos(uTime * 4.7 + 1.1);
      vec3 fireDir = normalize(vec3(0.0, -0.35, 0.9));
      float fireLit = max(dot(normal, fireDir), 0.0) * (0.35 + depth * 0.75);
      litCol += vec3(1.0, 0.44, 0.12) * fireLit * flicker * 0.20;
    } else if (uAtmosphere > 3.5 && uAtmosphere < 4.5) {
      // 4: Area 51 — slow sweeping desert perimeter searchlight cone
      float sweepX = 0.5 + sin(uTime * 0.55) * 0.38;
      float beam = exp(-pow((pUv.x - sweepX) * 4.2, 2.0)) * smoothstep(0.05, 0.85, pUv.y);
      litCol += vec3(0.75, 1.0, 0.80) * beam * (0.16 + ndl * 0.14);
    } else if (uAtmosphere > 4.5 && uAtmosphere < 5.5) {
      // 5: Pandora — bioluminescent canopy mist shimmer in deep valley layers
      float mist = noise2D(pUv * 4.5 + vec2(uTime * 0.12, -uTime * 0.06));
      litCol += vec3(0.18, 0.92, 0.72) * mist * farFactor * 0.22;
    } else if (uAtmosphere > 5.5) {
      // 6: Titanic / Berlin / Bermuda — drifting volumetric coastal mist
      float mist = noise2D(pUv * 3.8 + vec2(uTime * 0.15, uTime * 0.04));
      litCol = mix(litCol, litCol + uFogColor * 0.45, mist * farFactor * 0.42);
    } else {
      // 0: Mars / Agra / Egypt / Lunar / Federation / Manhattan — soft sunlit atmospheric drift
      float sunRay = exp(-pow((pUv.x - 0.32 - sin(uTime * 0.15) * 0.08) * 2.2, 2.0)) * smoothstep(0.0, 0.9, 1.0 - pUv.y);
      litCol += uLightColor * sunRay * (0.06 + farFactor * 0.14);
    }

    // Time Stone emerald facet rim glints during Mirror Dimension unfold
    if (uMethod > 1.5 && uBreach > 0.02) {
      float edgeSpark = smoothstep(0.42, 0.5, abs(fract(angle * 3.0 / 3.14159) - 0.5));
      litCol += vec3(0.24, 0.96, 0.68) * edgeSpark * uBreach * 0.65;
    }

    return litCol;
  }

  void main() {
    vec2 uv = vUv;

    // Emergency Extraction optical glitch when user triggers insured recall
    if (uExtraction > 0.005) {
      float band = step(0.65, hash12(vec2(floor(uv.y * 42.0), floor(uTime * 28.0))));
      uv.x += (band - 0.5) * 0.08 * uExtraction;
    }

    vec3 col;
    if (uBlend < 0.005) {
      col = renderVehicleStage(uv);
    } else if (uBlend > 0.995) {
      col = renderDestinationWorld(uv);
    } else {
      vec3 vCol = renderVehicleStage(uv);
      vec3 wCol = renderDestinationWorld(uv);
      col = mix(vCol, wCol, uBlend);
    }

    // Peak optical singularity light bloom right at the Act II handover
    vec2 centered = uv - 0.5;
    float radialGlow = exp(-dot(centered, centered) * 3.2);
    vec3 breachTint = uMethod < 0.5
      ? vec3(0.75, 0.93, 1.0)
      : uMethod < 1.5
        ? vec3(0.68, 0.85, 1.0)
        : vec3(0.55, 1.0, 0.80);
    col += breachTint * radialGlow * pow(uBreach, 1.5) * 1.15;

    // Extraction flash whiteout
    if (uExtraction > 0.005) {
      col = mix(col, vec3(0.95, 0.98, 1.0), smoothstep(0.45, 1.0, uExtraction));
    }

    // Subtle 35mm cinema finishing: gentle vignette & fine organic film grain
    float vig = 1.0 - smoothstep(0.42, 1.12, length(centered * vec2(1.18, 1.05)));
    col *= mix(0.78, 1.0, vig);

    float grain = (hash12(uv * 900.0 + fract(uTime) * 17.0) - 0.5) * 0.018;
    col += grain;

    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;

function loadTextureSafe(url: string, isSRGB: boolean): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        resolve(tex);
      },
      undefined,
      () => resolve(null),
    );
  });
}

function makeSolidTexture(r: number, g: number, b: number): THREE.DataTexture {
  const data = new Uint8Array([r, g, b, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.needsUpdate = true;
  return tex;
}

/** Subtle depth-placed atmospheric motes (Martian sunlit dust, Pandora spores, Atlantis bubbles, Lascaux embers) */
function EraAtmosphericMotes({
  eraProfile,
  warpProgressRef,
}: {
  eraProfile: EraWorldProfile;
  warpProgressRef: React.MutableRefObject<number>;
}) {
  const COUNT = 110;
  const pointsRef = useRef<THREE.Points>(null);

  const particleTex = useMemo(() => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.38)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(canvas);
    t.needsUpdate = true;
    return t;
  }, []);

  const { positions, seeds } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const s = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 8.5;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
      pos[i * 3 + 2] = 0.25 + Math.random() * 1.9;
      s[i * 3] = 0.2 + Math.random() * 0.7;
      s[i * 3 + 1] = Math.random() * Math.PI * 2;
      s[i * 3 + 2] = 0.5 + Math.random() * 0.9;
    }
    return { positions: pos, seeds: s };
  }, []);

  const moteColor = useMemo(() => {
    const [r, g, b] = eraProfile.lightColor;
    return new THREE.Color(r, g, b);
  }, [eraProfile.lightColor]);

  useFrame((state, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const mat = pts.material as THREE.PointsMaterial;
    const p = warpProgressRef.current;
    const visible = THREE.MathUtils.smoothstep(p, 0.72, 0.96);
    mat.opacity = visible * (eraProfile.atmosphere === 'pandora-spores' ? 0.65 : 0.34);
    if (visible < 0.01) return;

    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const t = state.clock.elapsedTime;
    const rises =
      eraProfile.atmosphere === 'atlantis-caustics' ||
      eraProfile.atmosphere === 'lascaux-fire' ||
      eraProfile.atmosphere === 'persia-embers' ||
      eraProfile.atmosphere === 'pandora-spores';
    const falls =
      eraProfile.atmosphere === 'berlin-snow' ||
      eraProfile.atmosphere === 'tokyo-neon-rain';

    for (let i = 0; i < COUNT; i++) {
      let x = attr.getX(i);
      let y = attr.getY(i);
      const z = attr.getZ(i);
      const spd = seeds[i * 3];
      const phase = seeds[i * 3 + 1];

      if (rises) {
        y += delta * (0.14 + spd * 0.24);
        x += Math.sin(t * 0.9 + phase) * delta * 0.14;
        if (y > 2.8) y = -2.6;
      } else if (falls) {
        y -= delta * (0.28 + spd * 0.45);
        x -= delta * 0.12;
        if (y < -2.8) y = 2.6;
        if (x < -4.5) x = 4.5;
      } else {
        // Gentle cross-drifting Martian dust / golden palace sunbeam motes
        x += delta * (0.12 + spd * 0.18);
        y += Math.sin(t * 0.65 + phase) * delta * 0.08;
        if (x > 4.5) x = -4.5;
      }
      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={particleTex}
        color={moteColor}
        size={eraProfile.atmosphere === 'pandora-spores' ? 0.13 : 0.075}
        transparent
        opacity={0}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

function DepthCinemaStage({
  method,
  listingImage,
  listingDepthMap,
  eraProfile,
  warpProgressRef,
  isArrived,
  lookTargetRef,
  zoomTargetRef,
  extractionGlitchRef,
}: PhotorealisticWarpCanvasProps) {
  const { camera, viewport } = useThree();
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  const smoothLookRef = useRef({ x: 0, y: 0 });
  const smoothZoomRef = useRef(0);
  const [worldAspect, setWorldAspect] = useState(16 / 9);

  // Neutral fallback textures so shader renders cleanly on frame 0 while textures resolve
  const neutralColor = useMemo(() => makeSolidTexture(10, 14, 22), []);
  const neutralDepth = useMemo(() => makeSolidTexture(128, 128, 128), []);

  const shaderMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uVehicleMap: { value: neutralColor as THREE.Texture },
          uVehicleDepth: { value: neutralDepth as THREE.Texture },
          uWorldMap: { value: neutralColor as THREE.Texture },
          uWorldDepth: { value: neutralDepth as THREE.Texture },
          uTime: { value: 0 },
          uWarp: { value: 0 },
          uBlend: { value: 0 },
          uMethod: { value: methodToIndex(method) },
          uAtmosphere: { value: atmosphereToIndex(eraProfile.atmosphere) },
          uBreach: { value: 0 },
          uFocusBlur: { value: 0 },
          uExtraction: { value: 0 },
          uParallax: { value: new THREE.Vector2(0, 0) },
          uLightColor: { value: new THREE.Vector3(...eraProfile.lightColor) },
          uFogColor: { value: new THREE.Vector3(...eraProfile.fogColor) },
          uFogDensity: { value: eraProfile.fogDensity },
          uDepthScale: { value: eraProfile.depthScale },
          uCurvature: { value: 0.24 },
        },
        vertexShader: STAGE_VERTEX_SHADER,
        fragmentShader: STAGE_FRAGMENT_SHADER,
      }),
    // Persistent material instance so React re-renders never reset texture uniforms
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    return () => {
      shaderMaterial.dispose();
      neutralColor.dispose();
      neutralDepth.dispose();
    };
  }, [shaderMaterial, neutralColor, neutralDepth]);

  // Sync dynamic uniforms when vehicle or listing changes (e.g. Switch Machine!)
  useEffect(() => {
    shaderMaterial.uniforms.uMethod.value = methodToIndex(method);
    shaderMaterial.uniforms.uAtmosphere.value = atmosphereToIndex(eraProfile.atmosphere);
    shaderMaterial.uniforms.uLightColor.value.set(...eraProfile.lightColor);
    shaderMaterial.uniforms.uFogColor.value.set(...eraProfile.fogColor);
    shaderMaterial.uniforms.uFogDensity.value = eraProfile.fogDensity;
    shaderMaterial.uniforms.uDepthScale.value = eraProfile.depthScale;
  }, [shaderMaterial, method, eraProfile]);

  // Preload & cache all 3 vehicle texture pairs so switching machines has ZERO black frames
  const vehicleCacheRef = useRef<Partial<Record<TeleportationMethodId, { img: THREE.Texture; dep: THREE.Texture }>>>({});

  useEffect(() => {
    let active = true;
    const allMethods: TeleportationMethodId[] = ['delorean', 'tardis', 'time-stone'];

    allMethods.forEach((m) => {
      if (vehicleCacheRef.current[m]) return;
      const veh = VEHICLE_ASSETS[m];
      Promise.all([loadTextureSafe(veh.image, true), loadTextureSafe(veh.depth, false)]).then(
        ([img, dep]) => {
          if (!active) {
            img?.dispose();
            dep?.dispose();
            return;
          }
          if (img && dep) {
            vehicleCacheRef.current[m] = { img, dep };
            if (m === method) {
              shaderMaterial.uniforms.uVehicleMap.value = img;
              shaderMaterial.uniforms.uVehicleDepth.value = dep;
            }
          }
        },
      );
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shaderMaterial]);

  // Swap active vehicle textures instantaneously from cache when method changes
  useEffect(() => {
    const cached = vehicleCacheRef.current[method];
    if (cached) {
      shaderMaterial.uniforms.uVehicleMap.value = cached.img;
      shaderMaterial.uniforms.uVehicleDepth.value = cached.dep;
      return;
    }
    let active = true;
    const veh = VEHICLE_ASSETS[method];
    Promise.all([loadTextureSafe(veh.image, true), loadTextureSafe(veh.depth, false)]).then(
      ([img, dep]) => {
        if (!active) {
          img?.dispose();
          dep?.dispose();
          return;
        }
        if (img && dep) {
          vehicleCacheRef.current[method] = { img, dep };
          shaderMaterial.uniforms.uVehicleMap.value = img;
          shaderMaterial.uniforms.uVehicleDepth.value = dep;
        }
      },
    );
    return () => {
      active = false;
    };
  }, [shaderMaterial, method]);

  // Load destination listing photo + Depth Anything V2 map independently (never disposed on vehicle switch!)
  useEffect(() => {
    let active = true;
    let prevImg: THREE.Texture | null = null;
    let prevDep: THREE.Texture | null = null;

    Promise.all([
      loadTextureSafe(listingImage, true),
      loadTextureSafe(listingDepthMap, false),
    ]).then(([wImg, wDep]) => {
      if (!active) {
        wImg?.dispose();
        wDep?.dispose();
        return;
      }
      if (wImg) {
        prevImg = wImg;
        shaderMaterial.uniforms.uWorldMap.value = wImg;
        const img = wImg.image as HTMLImageElement | undefined;
        if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
          setWorldAspect(img.naturalWidth / img.naturalHeight);
        }
      }
      if (wDep) {
        prevDep = wDep;
        shaderMaterial.uniforms.uWorldDepth.value = wDep;
      }
    });

    return () => {
      active = false;
      prevImg?.dispose();
      prevDep?.dispose();
    };
  }, [shaderMaterial, listingImage, listingDepthMap]);

  // Dispose cached vehicle textures cleanly on full unmount
  useEffect(() => {
    const cache = vehicleCacheRef.current;
    return () => {
      Object.values(cache).forEach((entry) => {
        entry?.img.dispose();
        entry?.dep.dispose();
      });
    };
  }, []);

  // Compute cinema plane dimensions with generous overscan so 3D camera orbit NEVER exposes edges
  const planeSize = useMemo(() => {
    const viewAspect = viewport.width / Math.max(0.001, viewport.height);
    const overscan = 1.26;
    if (viewAspect >= worldAspect) {
      const w = viewport.width * overscan;
      return [w, w / worldAspect] as [number, number];
    }
    const h = viewport.height * overscan;
    return [h * worldAspect, h] as [number, number];
  }, [viewport.width, viewport.height, worldAspect]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const p = warpProgressRef.current;
    const persp = camera as THREE.PerspectiveCamera;

    // 3-Act transitions:
    //   Act I  (0.00 -> 0.46): Vehicle 3D scene pushing forward
    //   Act II (0.44 -> 0.74): Optical breach cross-morph into destination 3D scene
    //   Act III (0.72 -> 1.00+): Slow IMAX dolly-in & interactive 3D exploration
    const blend = THREE.MathUtils.smoothstep(p, 0.48, 0.74);
    const breachUp = THREE.MathUtils.smoothstep(p, 0.36, 0.58);
    const breachDown = 1 - THREE.MathUtils.smoothstep(p, 0.62, 0.86);
    const breach = breachUp * breachDown;

    // Rack focus from dreamy arrival bokeh into razor-sharp photography
    const focusBlur = THREE.MathUtils.smoothstep(p, 0.56, 0.74) * (1 - THREE.MathUtils.smoothstep(p, 0.76, 0.96));

    // Smooth pointer/hotspot look target
    const targetX = isArrived ? lookTargetRef.current.x : Math.sin(t * 0.8) * 0.14;
    const targetY = isArrived ? lookTargetRef.current.y : Math.cos(t * 0.6) * 0.08;
    const damp = 1 - Math.exp(-delta * 4.5);
    smoothLookRef.current.x = THREE.MathUtils.lerp(smoothLookRef.current.x, targetX, damp);
    smoothLookRef.current.y = THREE.MathUtils.lerp(smoothLookRef.current.y, targetY, damp);
    smoothZoomRef.current = THREE.MathUtils.lerp(
      smoothZoomRef.current,
      isArrived ? zoomTargetRef.current : 0,
      damp,
    );

    // Subtle organic cinema handheld breathing
    const breathX = Math.sin(t * 0.55) * 0.055;
    const breathY = Math.cos(t * 0.42) * 0.038;

    // 6-DOF Cinema Camera Choreography across all 3 Acts
    let camZ = 4.6;
    let camFov = 48;
    let shake = 0;

    if (p < 0.58) {
      // Act I: physically glide forward through the DeLorean cockpit / TARDIS doors / Time Stone core
      const act1 = p / 0.58;
      camZ = THREE.MathUtils.lerp(4.75, 3.35, Math.pow(act1, 1.35));
      camFov = method === 'delorean'
        ? THREE.MathUtils.lerp(46, 62, Math.pow(act1, 1.5))
        : THREE.MathUtils.lerp(47, 56, act1);
      shake = method === 'delorean'
        ? THREE.MathUtils.smoothstep(act1, 0.45, 0.95) * 0.045
        : THREE.MathUtils.smoothstep(act1, 0.5, 0.95) * 0.02;
    } else if (p < 1.0) {
      // Act II -> III: emerge from optical breach and slowly dolly into the living 3D photograph
      const act3 = (p - 0.58) / 0.42;
      const eased = 1 - Math.pow(1 - act3, 2.6);
      camZ = THREE.MathUtils.lerp(5.05, 4.32, eased);
      camFov = THREE.MathUtils.lerp(56, 46, eased);
    } else {
      // Interactive Living 3D World: user controls dolly zoom + smooth 3D orbit!
      camZ = 4.32 - smoothZoomRef.current * 0.72;
      camFov = 46 - smoothZoomRef.current * 4.0;
    }

    persp.position.x =
      smoothLookRef.current.x * 0.42 + breathX + Math.sin(t * 44) * shake;
    persp.position.y =
      -smoothLookRef.current.y * 0.26 + breathY + Math.cos(t * 53) * shake;
    persp.position.z = THREE.MathUtils.lerp(persp.position.z, camZ, 0.14);
    persp.lookAt(
      smoothLookRef.current.x * 0.12,
      -smoothLookRef.current.y * 0.08,
      0,
    );

    if (Math.abs(persp.fov - camFov) > 0.02) {
      persp.fov = THREE.MathUtils.lerp(persp.fov, camFov, 0.12);
      persp.updateProjectionMatrix();
    }

    // Update shader uniforms directly on persistent ShaderMaterial
    shaderMaterial.uniforms.uTime.value = t;
    shaderMaterial.uniforms.uWarp.value = p;
    shaderMaterial.uniforms.uBlend.value = blend;
    shaderMaterial.uniforms.uBreach.value = breach;
    shaderMaterial.uniforms.uFocusBlur.value = focusBlur;
    shaderMaterial.uniforms.uExtraction.value = extractionGlitchRef.current;
    shaderMaterial.uniforms.uParallax.value.set(
      smoothLookRef.current.x + breathX * 1.4,
      -smoothLookRef.current.y + breathY * 1.4,
    );
    shaderMaterial.uniforms.uDepthScale.value = THREE.MathUtils.lerp(
      method === 'tardis' ? 0.56 : 0.46,
      eraProfile.depthScale,
      blend,
    );
  });

  return (
    <>
      <mesh ref={meshRef} position={[0, 0, 0]}>
        <planeGeometry args={[planeSize[0], planeSize[1], 72, 48]} />
        <primitive object={shaderMaterial} attach="material" />
      </mesh>
      <EraAtmosphericMotes eraProfile={eraProfile} warpProgressRef={warpProgressRef} />
    </>
  );
}

export function PhotorealisticWarpCanvas(props: PhotorealisticWarpCanvasProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.6], fov: 48, near: 0.1, far: 40 }}
      dpr={[1, 1.5]}
      gl={{
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.02,
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#05070B']} />
      <DepthCinemaStage {...props} />
    </Canvas>
  );
}
