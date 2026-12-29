import type { ListingDetails, SleepingArrangement } from '../types/database';
import { galleries } from './listing-galleries';
import { MANHATTAN_LOFT_ID } from './manhattan-loft';

export const MARS_ID = galleries.mars.id;

interface Room extends SleepingArrangement {
  photo?: string;
  caption?: string;
  displayName?: string;
}

// Match the stored room name even if the updated photo uses a different label.
const rooms: Record<string, Room[]> = {
  [galleries.pandora.id]: [
    { room: 'Bioluminescent Nest', beds: '1 woven hammock bed', photo: 'nest' },
  ],
  [MARS_ID]: [
    {
      room: 'Zero-G Sleep Pod',
      beds: '2 zero-gravity suspension pods',
      caption: '2 zero-G pods',
      photo: 'bedroom',
    },
  ],
  [galleries.lunar.id]: [
    {
      room: 'Master Suite',
      beds: '1 king bed (magnetic retention)',
      caption: '1 magnetic king bed',
      photo: 'bedroom',
    },
    { room: 'Earth View Room', beds: '1 queen bed' },
    {
      room: 'Lunar Module Room',
      beds: '2 single bunks (astronaut style)',
      caption: '2 single bunks',
    },
  ],
  [galleries.nile.id]: [
    {
      room: "Pharaoh's Suite",
      beds: '1 king wooden platform bed',
      caption: '1 king platform bed',
      photo: 'chamber',
    },
    { room: "Scribe's Chamber", beds: '1 queen bed' },
    { room: "Servant's Quarters", beds: '2 single reed beds' },
  ],
  [galleries.federation.id]: [
    {
      room: 'Primary Suite',
      beds: '1 king bed (auto-adjusting firmness)',
      caption: '1 king bed',
      photo: 'primary',
    },
    { room: 'Secondary Suite', beds: '1 queen bed', photo: 'guest' },
  ],
  [galleries.atlantis.id]: [
    {
      room: 'Underwater Suite',
      displayName: 'Harbor Suite',
      beds: '1 floating crystal bed',
      caption: '1 canopy bed',
      photo: 'bedroom',
    },
  ],
  [galleries.titanic.id]: [
    {
      room: 'First-Class Stateroom',
      beds: '1 queen bed with mahogany frame',
      caption: '1 queen bed',
      photo: 'bedroom',
    },
  ],
  [galleries.bermuda.id]: [
    { room: 'Research Quarters A', beds: '2 single bunks', photo: 'bunks' },
    { room: 'Research Quarters B', beds: '2 single bunks' },
    { room: 'Research Quarters C', beds: '2 single bunks' },
  ],
  [galleries.berlin.id]: [
    {
      room: 'Main Loft',
      beds: '1 double bed, 2 cots (resistance-style)',
      caption: '1 double bed, 2 cots',
      photo: 'sleeping',
    },
  ],
  [galleries.alexander.id]: [
    {
      room: "Commander's Quarters",
      beds: '1 campaign bed with Persian rugs',
      caption: '1 campaign cot',
      photo: 'cot',
    },
  ],
  [galleries.agra.id]: [
    {
      room: 'Royal Bedchamber',
      beds: '1 king bed with silk canopy',
      caption: '1 king canopy bed',
      photo: 'bedroom',
    },
  ],
  [galleries.tokyo.id]: [
    {
      room: 'Capsule Pod',
      beds: '1 Neo-Showa sleeping platform with memory foam from Dimension C-137',
      caption: '1 memory foam bed',
      photo: 'bedroom',
    },
  ],
  [galleries.area51.id]: [
    { room: 'Barracks Room A', beds: '2 military bunks', photo: 'bedroom' },
    { room: 'Barracks Room B', beds: '2 military bunks' },
  ],
  [galleries.lascaux.id]: [
    {
      room: 'Main Cave',
      beds: 'Communal fur pile (mammoth, very soft)',
      caption: '1 shared pile of soft hides',
      photo: 'bedroom',
    },
  ],
};

export function listingRooms(id: string) {
  return rooms[id === 'mock-2' ? MARS_ID : id] ?? [];
}

function parseRooms(value: ListingDetails['sleeping_arrangements']): SleepingArrangement[] {
  if (!value) return [];
  try {
    const data = typeof value === 'string' ? JSON.parse(value) : value;
    return Array.isArray(data)
      ? data.filter(r => typeof r?.room === 'string' && typeof r.beds === 'string')
      : [];
  } catch {
    return [];
  }
}

export function sleepingRooms(
  listing: Pick<ListingDetails, 'id' | 'listing_images' | 'sleeping_arrangements'>
) {
  const images = listing.listing_images;
  const available = parseRooms(listing.sleeping_arrangements);
  const known = listingRooms(listing.id);
  const used = new Set<string>();

  return available.map(({ room, beds, image_url }, index) => {
    const match = known.find(item => item.room === room);
    const photo =
      listing.id === MANHATTAN_LOFT_ID && room === 'Monica’s room' ? 'bedroom' : match?.photo;
    const specific = images.find(
      img => (photo && img.id === listing.id + '-' + photo) || img.caption === room
    );
    // A generic bedroom shot belongs to just the primary room, never every bunk.
    const primary =
      index === 0 && (available.length === 1 || match === known[0])
        ? images.find(
            img =>
              img.id === listing.id + '-bedroom' || img.caption?.trim().toLowerCase() === 'bedroom'
          )
        : undefined;
    // Older stays also store a separate JPEG. Use the gallery version so that
    // opening the photo starts on this bedroom and keeps the adjacent previews.
    const url = specific?.image_url || primary?.image_url || image_url;
    const src = url && !used.has(url) ? url : undefined;
    if (src) used.add(src);
    return {
      room: match?.displayName ?? room,
      beds: match?.beds === beds && match.caption ? match.caption : beds,
      src,
      alt: images.find(img => img.image_url === src)?.caption || room,
    };
  });
}
