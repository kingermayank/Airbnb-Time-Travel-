import type { ComponentType } from 'react';

export type Vec3 = [number, number, number];

/** A place to stand in the scene: where the eye is and what it looks at first. */
export interface Viewpoint {
  label: string;
  position: Vec3;
  look: Vec3;
  /** Field of view in degrees for this spot. Defaults to 62. */
  fov?: number;
}

export interface ImmersiveSceneDef {
  listingId: string;
  /** Short line under the title in the viewer, e.g. "Olympus Mons Base · 2050 CE". */
  caption: string;
  /** Colour shown while the scene loads, so the fade-in matches the scene. */
  loadingColor: string;
  views: Viewpoint[];
  load: () => Promise<{ default: ComponentType<SceneProps> }>;
}

export interface SceneProps {
  /** True on phones and small tablets: scenes skip shadows and heavy extras. */
  lite: boolean;
}
