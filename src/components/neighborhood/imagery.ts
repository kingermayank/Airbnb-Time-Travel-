import type { MapId } from './places';

// The local scenes share a 3:2 plane with the authored routes and labels.
// Decode one scene per listing, outside the animation loop.
export async function loadImagery(key: MapId, signal: AbortSignal) {
  const image = new Image();
  image.src = '/images/neighborhoods/satellite/' + key + '.webp';
  const [, village] = await Promise.all([
    image.decode(),
    key === 'nyc' ? import('./village.json') : undefined,
  ]);
  if (signal.aborted) return null;
  const streetLabels: Record<string, number[][]> | undefined = village?.default.streetLabels;
  return { image, streetLabels };
}

export const orbitalViews = {
  mars: {
    title: 'Olympus Mons',
    location: 'Mars',
    description:
      'The volcano spans about 600 km. Your pod sits on the southeast flank, between two ancient lava flows.',
    site: 'Olympus Colony',
    x: 61,
    y: 66,
    credit: 'Viking 1 · NASA/JPL',
    href: 'https://science.nasa.gov/photojournal/color-mosaic-of-olympus-mons/',
  },
  moon: {
    title: 'Sea of Tranquility',
    location: 'Moon',
    description:
      'This dark plain is an ancient sea of basalt. The Lunar Hilton sits near the Apollo 11 landing site, just north of the lunar equator.',
    site: 'Lunar Hilton',
    x: 69,
    y: 49.5,
    credit: 'LRO · NASA/GSFC/Arizona State University',
    href: 'https://science.nasa.gov/photojournal/nearside-spectacular/',
  },
};
