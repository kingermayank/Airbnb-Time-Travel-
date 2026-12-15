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
      { label: 'Lounge', position: [0.8, 1.55, -0.6], look: [-2.6, 1.3, 10] },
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
  {
    listingId: 'a1b2c3d4-e5f6-7890-abcd-333333333333',
    caption: 'Sea of Tranquility · 2156 CE',
    loadingColor: '#05070c',
    views: [
      { label: 'Salon', position: [1.6, 13.6, 3.1], look: [-58, 62, -620] },
      { label: 'Balcony', position: [0.5, 13.6, -4.6], look: [3, 12.4, -6] },
      { label: 'Dining nook', position: [1.5, 13.6, 2.2], look: [-3.6, 12.6, -0.6] },
    ],
    load: () => import('./scenes/lunar'),
  },
  {
    listingId: 'a7c3e8f1-5b2d-4a9e-8c6f-3d1e7b4a2c5f',
    caption: 'Neo-Shinjuku · 2087 CE (Parallel)',
    loadingColor: '#0b1218',
    views: [
      { label: 'Living room', position: [0.5, 1.5, 2.0], look: [-0.3, 1.2, -6] },
      { label: 'Window', position: [0, 1.55, -1.5], look: [-4, 1, -40] },
      { label: 'Sleeping nook', position: [0.9, 1.3, 0.8], look: [-3.5, 0.9, 0.2] },
    ],
    load: () => import('./scenes/tokyo'),
  },
  {
    listingId: 'a1b2c3d4-e5f6-7890-abcd-777777777777',
    caption: 'Groom Lake, Nevada · 1962 CE',
    loadingColor: '#2b2418',
    views: [
      { label: 'Bunk room', position: [1.8, 1.6, 1.4], look: [-1.8, 0.8, -1.4] },
      { label: 'Radio desk', position: [-0.6, 1.55, 0.9], look: [1.2, 1.0, -2.1] },
      { label: 'The yard', position: [7, 1.7, 12], look: [-2, 2, 0], fov: 60 },
    ],
    load: () => import('./scenes/area51'),
  },
  {
    listingId: '903e8b2c-dc8d-4d37-98f4-b98d1b250ae5',
    caption: 'Above a bookshop, Berlin · 1944',
    loadingColor: '#1f1814',
    views: [
      { label: 'Loft', position: [2.4, 1.6, 0.8], look: [-1.5, 1.0, -1.2] },
      { label: 'Stove corner', position: [0.6, 1.5, 0.6], look: [-3.2, 1.2, -2.2] },
      { label: 'Window', position: [2.2, 1.6, 0.1], look: [40, -4, 6] },
    ],
    load: () => import('./scenes/berlin'),
  },
  {
    listingId: 'cf84c7ff-aea0-49f3-ad12-3bc09a52326b',
    caption: 'The harbour of Atlantis · c. 9600 BCE',
    loadingColor: '#123a44',
    views: [
      { label: 'Courtyard', position: [3, 5.6, 5], look: [-2, 5.5, -8] },
      { label: 'Loggia', position: [-3.5, 5.2, -10.4], look: [60, 20, 420] },
      { label: 'Landing', position: [1.5, 1.7, 14.6], look: [0, 6, -4] },
    ],
    load: () => import('./scenes/atlantis'),
  },
  {
    listingId: '385e8c54-9458-4fc4-8482-4b2efe7efc2b',
    caption: 'The Persian hills · 330 BCE',
    loadingColor: '#3a2a1a',
    views: [
      { label: 'Map table', position: [1.3, 1.6, 2.1], look: [-1, 0.7, -0.6] },
      { label: 'Valley view', position: [0.4, 1.6, 2.6], look: [12, -5, 60] },
      { label: 'Campfire', position: [-0.6, 1.6, 9.5], look: [0, 1.3, -1] },
    ],
    load: () => import('./scenes/alexander'),
  },
  {
    listingId: '41f8401a-e8a8-42fa-9809-10604c91d274',
    caption: 'Hallelujah Mountains, Pandora · 2154 CE',
    loadingColor: '#141a33',
    views: [
      { label: 'Platform', position: [2.6, 1.7, 4.6], look: [-0.6, 1.0, -1.8] },
      { label: 'Hammock', position: [-0.6, 1.7, -1.0], look: [6, 0.6, 26] },
      { label: 'Bridge', position: [3.6, 1.2, 15], look: [0, 1.2, 0] },
    ],
    load: () => import('./scenes/pandora'),
  },
  {
    listingId: '32bb68c5-f89a-4a83-a8f3-90b712482575',
    caption: 'West bank of the Nile · c. 2560 BCE',
    loadingColor: '#3a2c1c',
    views: [
      { label: 'Shaded terrace', position: [2.4, 1.6, 1.5], look: [-3, 1.8, -6.5] },
      { label: 'Garden', position: [0.5, 1.6, 7.5], look: [-4.5, 0.6, 3] },
      { label: 'River view', position: [1, 1.7, 10], look: [-140, 45, 560], fov: 52 },
    ],
    load: () => import('./scenes/nile'),
  },
  {
    listingId: 'a1b2c3d4-e5f6-7890-abcd-666666666666',
    caption: 'Open Atlantic, Bermuda Triangle · 1953 CE (?)',
    loadingColor: '#141c22',
    views: [
      { label: 'Radio desk', position: [-0.2, 11.65, -0.9], look: [-0.3, 10.95, 2.2] },
      { label: 'Bunks and lab', position: [1.9, 11.6, 1.3], look: [-1.5, 11.0, -1.4] },
      { label: 'Deck', position: [9.6, 11.7, -5], look: [0, 10.9, 4] },
    ],
    load: () => import('./scenes/bermuda'),
  },
  {
    listingId: 'a1b2c3d4-e5f6-7890-abcd-555555555555',
    caption: 'Starfleet Academy, San Francisco · 2364 CE',
    loadingColor: '#1d2a33',
    views: [
      { label: 'Salon', position: [-0.2, 1.65, 3.3], look: [-500, 40, -1500] },
      { label: 'Council room', position: [0.6, 1.6, 2.8], look: [3.2, 0.8, -0.6] },
      { label: 'Terrace', position: [2, 1.6, -5.5], look: [-500, 80, -1500], fov: 50 },
    ],
    load: () => import('./scenes/federation'),
  },
  {
    listingId: 'a1b2c3d4-e5f6-7890-abcd-888888888888',
    caption: 'Vézère valley, Lascaux · 15,000 BCE',
    loadingColor: '#1c140d',
    views: [
      { label: 'Fireside', position: [-1.6, 1.3, -1.4], look: [4, -3, 40] },
      { label: 'Shelter', position: [1, 1.6, 6.5], look: [0, 1.6, -6] },
      { label: 'Painted chamber', position: [1.0, 1.5, -14.6], look: [-2.6, 2.3, -19.6] },
    ],
    load: () => import('./scenes/lascaux'),
  },
  {
    listingId: 'ecd51b03-31c4-4ee6-8b82-b5e4d9ce9e93',
    caption: 'Greenwich Village, New York · 1995',
    loadingColor: '#2a2236',
    views: [
      { label: 'Living room', position: [-0.2, 1.6, 2.7], look: [-3, 1, -1.2] },
      { label: 'Kitchen', position: [0, 1.6, 1.4], look: [4, 1.2, -1.8] },
      { label: 'Balcony', position: [1, 1.6, 4.5], look: [0, 6, 24] },
    ],
    load: () => import('./scenes/manhattan'),
  },
];

const byId = new Map(scenes.map((s) => [s.listingId, s]));

export function getImmersiveScene(listingId: string | undefined | null) {
  return listingId ? byId.get(listingId) : undefined;
}

export function hasImmersiveScene(listingId: string | undefined | null) {
  return !!listingId && byId.has(listingId);
}
