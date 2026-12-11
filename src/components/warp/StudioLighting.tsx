import React from 'react';
import { Environment, Lightformer } from '@react-three/drei';

interface StudioLightingProps {
  /** Overall studio illumination multiplier (default 1.0) */
  intensity?: number;
}

/**
 * Clean, bright Apple-keynote studio lighting rig using procedural Lightformers.
 * Zero external HDRI network fetches (100% reliable, instant first frame) while delivering
 * crisp, realistic studio reflections on brushed stainless steel, satin blue lacquer, and antique gold.
 */
export const StudioLighting: React.FC<StudioLightingProps> = ({ intensity = 1 }) => {
  return (
    <>
      <ambientLight intensity={0.48 * intensity} color="#fffaf5" />
      <hemisphereLight args={['#ffffff', '#e6ddd4', 0.55 * intensity]} />

      {/* Warm-white key light from upper front-left */}
      <directionalLight
        position={[-3.2, 5.2, 4.4]}
        intensity={1.55 * intensity}
        color="#fffbf4"
      />
      {/* Cool crisp fill light from right */}
      <directionalLight
        position={[4.2, 3.0, 2.8]}
        intensity={0.78 * intensity}
        color="#eef5ff"
      />
      {/* Subtle overhead rim separation light */}
      <directionalLight
        position={[0.4, 4.5, -4.5]}
        intensity={0.62 * intensity}
        color="#ffffff"
      />

      {/* Procedural studio softbox environment map for PBR reflections */}
      <Environment resolution={256} frames={1} environmentIntensity={0.9 * intensity}>
        {/* Main overhead studio softbox */}
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#ffffff"
          position={[0, 6, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 6, 1]}
        />
        {/* Left warm key softbox */}
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#fff6eb"
          position={[-6, 3, 4]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[6, 5, 1]}
        />
        {/* Right crisp cool fill panel */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#edf4ff"
          position={[6, 2.5, 3]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[6, 5, 1]}
        />
        {/* Back rim strip for crisp silhouette highlight */}
        <Lightformer
          form="ring"
          intensity={1.4}
          color="#ffffff"
          position={[0, 3, -6]}
          scale={5}
        />
        {/* Warm studio floor bounce */}
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#f4efe9"
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[14, 14, 1]}
        />
      </Environment>
    </>
  );
};
