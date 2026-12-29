import type { Host, Listing, ListingDetails, ListingWithHost, Review } from '../types/database';

export const MANHATTAN_LOFT_ID = 'ecd51b03-31c4-4ee6-8b82-b5e4d9ce9e93';
const folder = '/images/manhattan-loft';
const street = '90 Bedford Street';

export const loftCard = {
  title: 'Monica’s Apartment, New York',
  date: '1995',
  image: `${folder}/home.webp`,
};

// The first photo is the cover. The next four fill the desktop grid.
const photos = [
  ['living-room', 'The view from Monica’s sofa to the open kitchen and the yellow frame on the door'],
  ['bedford', 'The navy awnings at 90 Bedford Street on the corner of Grove Street'],
  ['kitchen', 'Blue kitchen shelves and the yellow frame on Monica’s purple door'],
  ['balcony', 'The brick balcony overlooking the Greenwich Village courtyard'],
  ['bedroom', 'Monica’s bedroom with a painted wooden bed and a floral quilt'],
] as const;

const apartment = {
  title: loftCard.title,
  date: loftCard.date,
  thumbnail_image: loftCard.image,
  main_image: `${folder}/${photos[0][0]}.webp`,
  property_type: 'Entire apartment in Greenwich\u00a0Village',
  location_description: `${street}, Greenwich Village, New York, NY 10014`,
  short_description: 'Step into 1995 at Monica and Rachel’s two-bedroom apartment in Greenwich Village.',
  key_features: [
    { title: 'The one with the purple door', description: `${street}, New York, NY 10014` },
    { title: 'A kitchen made for company', description: 'Four mismatched chairs at the table. Somehow we always fit six.' },
    { title: 'New York, 1995', description: 'I’ve left a street map and a couple of subway tokens by the phone.' },
  ],
  full_description: `Look for the navy awnings at the corner of Bedford and Grove. Upstairs, you’ll know Apartment 20 by the little yellow frame around the peephole. If you find a foosball table, you’re at Joey and Chandler’s across the hall.

Rachel and I are away, so the place is yours. Our two bedrooms are just off the living room. In the morning, grab a mug from the blue shelves and take your coffee out to the balcony before the rest of the Village wakes up.

Walk over to Washington Square Park, browse the record shops on Bleecker Street, then stop at Central Perk on your way home. If the orange couch is free, sit down. That almost never happens.

And please use a coaster. You get to warp home. I get to live with that coffee ring for the next thirty years.`,
  bedrooms: 2,
  beds: 2,
  baths: 1,
  sleeping_arrangements: [
    { room: 'Monica’s room', beds: '1 queen bed' },
    { room: 'Rachel’s room', beds: '1 double bed' },
  ],
} satisfies Partial<Listing>;

const amenityNames = [
  'Fully stocked kitchen',
  'Balcony overlooking the courtyard',
  'Gas stove and oven',
  'Round dining table',
  'Writing desk by the window',
  'Landline phone and answering machine',
  'TV with a VCR',
  'VHS collection',
  'Cast-iron radiator heating',
  'Manhattan street map',
  'Subway tokens',
];

function apartmentHost(host: Host | null) {
  if (host?.name !== 'Monica Geller') return host;
  return {
    ...host,
    description: 'I’m Monica. I’m a chef, and this was my grandmother’s apartment. I still use her recipes, though I did reorganize the recipe box. Twice. Tell me what you like for breakfast and I’ll leave something in the fridge with your name on it. The labels are important. Joey has a key.',
  };
}

// Keep the live price, guest limit, reviews and host details when replacing the old loft copy.
export function withApartmentCopy(listing: ListingWithHost): ListingWithHost {
  if (listing.id !== MANHATTAN_LOFT_ID) return listing;
  return { ...listing, ...apartment, hosts: apartmentHost(listing.hosts) };
}

export function apartmentImages(createdAt: string) {
  return photos.map(([name, caption], index) => ({
    id: `${MANHATTAN_LOFT_ID}-${name}`,
    listing_id: MANHATTAN_LOFT_ID,
    image_url: `${folder}/${name}.webp`,
    image_order: index + 1,
    caption,
    created_at: createdAt,
  }));
}

export function apartmentDetails(listing: ListingWithHost, reviews: Review[]): ListingDetails {
  return {
    ...withApartmentCopy(listing),
    reviews,
    listing_images: apartmentImages(listing.created_at),
    amenities: amenityNames.map((name, index) => ({
      id: `${listing.id}-amenity-${index}`,
      name,
      icon_url: null,
      created_at: listing.created_at,
    })),
  };
}
