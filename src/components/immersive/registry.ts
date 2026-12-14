import type { ImmersiveSceneDef } from './types';

/**
 * One immersive 3D scene per WarpBnB stay, keyed by listing id.
 * Each scene is its own lazily loaded chunk, so a listing page only
 * downloads the 3D code when a guest opens its view.
 */
const scenes: ImmersiveSceneDef[] = [
  {
    listingId: '10b2efa4-819b-4a10-99a0-1f5dc580b080',
    caption: 'Olympus Mons Base · 2050 CE',
    loadingColor: '#3a1d12',
    views: [
      { label: 'Lounge', position: [-0.6, 1.55, -0.75], look: [1.5, 1.35, 10] },
      { label: 'Kitchen', position: [-1.6, 1.6, 0.9], look: [-4.8, 1.1, -1.6] },
      { label: 'Bedroom', position: [2.7, 1.6, 1.05], look: [5.6, 1.1, -1.0] },
      { label: 'Outside', position: [11, 1.7, 14], look: [-2, 1.4, 0], fov: 58 },
    ],
    load: () => import('./scenes/mars'),
  },
];

const byId = new Map(scenes.map((s) => [s.listingId, s]));

export function getImmersiveScene(listingId: string | undefined | null) {
  return listingId ? byId.get(listingId) : undefined;
}

export function hasImmersiveScene(listingId: string | undefined | null) {
  return !!listingId && byId.has(listingId);
}
