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
  {
    listingId: 'bdf429ac-9274-44e1-9986-b43dcffe87e9',
    caption: 'Agra · 1650 CE',
    loadingColor: '#3b2a1c',
    views: [
      { label: 'Courtyard', position: [0, 1.6, 6], look: [0, 1.8, -8] },
      { label: 'Pavilion', position: [0.4, 1.25, -8.6], look: [0, 1.2, 6] },
      { label: 'Terrace', position: [3.5, 1.6, 9.2], look: [-60, 14, 330], fov: 50 },
      { label: 'Arcade', position: [-9.4, 1.6, -4], look: [0, 1.2, 2] },
    ],
    load: () => import('./scenes/agra'),
  },
  {
    listingId: '0580d737-156f-49ea-abcb-621797f493cf',
    caption: 'B-Deck, North Atlantic · April 1912',
    loadingColor: '#2a2420',
    views: [
      { label: 'Sitting room', position: [-2.4, 1.6, 0.6], look: [1.2, 1.1, 2.4] },
      { label: 'Bedroom', position: [2.2, 1.6, 1.4], look: [-1.4, 0.9, -1.8] },
      { label: 'Promenade', position: [-6, 1.65, 4.6], look: [8, 1.2, 7.5] },
    ],
    load: () => import('./scenes/titanic'),
  },
];

const byId = new Map(scenes.map((s) => [s.listingId, s]));

export function getImmersiveScene(listingId: string | undefined | null) {
  return listingId ? byId.get(listingId) : undefined;
}

export function hasImmersiveScene(listingId: string | undefined | null) {
  return !!listingId && byId.has(listingId);
}
