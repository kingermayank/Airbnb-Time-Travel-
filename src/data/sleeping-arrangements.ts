import type { ListingDetails, ListingImage, SleepingArrangement } from '../types/database';
import { galleries } from './listing-galleries';
import { MANHATTAN_LOFT_ID } from './manhattan-loft';

export const MARS_ID = '10b2efa4-819b-4a10-99a0-1f5dc580b080';

interface Room extends SleepingArrangement {
  photo?: string;
  caption?: string;
  demoFile?: string;
}

// The room names and bed setups mirror the listing snapshots for the offline demo.
// On live listings, match a photo by room and shorten only the known long copy.
const rooms: Record<string, Room[]> = {
  [galleries.pandora.id]: [
    { room: 'Bioluminescent Nest', beds: '1 woven hammock bed', photo: 'nest' },
  ],
  [MARS_ID]: [
    {
      room: 'Zero-G Sleep Pod',
      beds: '2 zero-gravity suspension pods',
      caption: '2 zero-G pods',
      demoFile: 'v3-bedroom-aa317ac442.webp',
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
    { room: 'Underwater Suite', beds: '1 floating crystal bed', photo: 'bedroom' },
  ],
  '0580d737-156f-49ea-abcb-621797f493cf': [
    {
      room: 'First-Class Stateroom',
      beds: '1 queen bed with mahogany frame',
      caption: '1 queen bed',
      demoFile: 'v3-bedroom-54234fb306.webp',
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
  'bdf429ac-9274-44e1-9986-b43dcffe87e9': [
    {
      room: 'Royal Bedchamber',
      beds: '1 king bed with silk canopy',
      caption: '1 king canopy bed',
      demoFile: 'v3-bedroom-a09806a9f6.webp',
    },
  ],
  'a7c3e8f1-5b2d-4a9e-8c6f-3d1e7b4a2c5f': [
    {
      room: 'Capsule Pod',
      beds: '1 Neo-Showa sleeping platform with memory foam from Dimension C-137',
      caption: '1 memory foam bed',
      demoFile: 'bedroom-09d7a2811e.webp',
    },
  ],
  'a1b2c3d4-e5f6-7890-abcd-777777777777': [
    { room: 'Barracks Room A', beds: '2 military bunks', demoFile: 'v3-bedroom-89d97478ba.webp' },
    { room: 'Barracks Room B', beds: '2 military bunks' },
  ],
  'a1b2c3d4-e5f6-7890-abcd-888888888888': [
    {
      room: 'Main Cave',
      beds: 'Communal fur pile (mammoth, very soft)',
      caption: '1 shared pile of mammoth fur',
      demoFile: 'v3-bedroom-50522ad035.webp',
    },
  ],
};

export function listingRooms(id: string) {
  return rooms[id === 'mock-2' ? MARS_ID : id] ?? [];
}

export function demoRoomPhotos(id: string, createdAt: string): ListingImage[] {
  const listingId = id === 'mock-2' ? MARS_ID : id;
  const file = listingRooms(id)[0]?.demoFile;
  if (!file) return [];
  return [
    {
      id: id + '-bedroom',
      listing_id: id,
      image_url:
        'https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/' +
        listingId +
        '/display/' +
        file,
      image_order: 2,
      caption: 'Bedroom',
      created_at: createdAt,
    },
  ];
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

export function sleepingRooms(listing: ListingDetails) {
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
        ? images.find(img => img.caption?.trim().toLowerCase() === 'bedroom')
        : undefined;
    // Older stays also store a separate JPEG. Use the gallery version so that
    // opening the photo starts on this bedroom and keeps the adjacent previews.
    const url = specific?.image_url || primary?.image_url || image_url;
    const src = url && !used.has(url) ? url : undefined;
    if (src) used.add(src);
    return {
      room,
      beds: match?.beds === beds && match.caption ? match.caption : beds,
      src,
      alt: images.find(img => img.image_url === src)?.caption || room,
    };
  });
}
