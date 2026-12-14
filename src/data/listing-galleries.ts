import type { Listing, ListingImage } from '../types/database';

type Photo = [name: string, caption: string, originalUrl?: string];
type DemoDetails = Pick<Listing, 'property_type' | 'bedrooms' | 'beds' | 'baths' | 'full_description'>;

function gallery(id: string, folder: string, photos: [Photo, ...Photo[]], demo: DemoDetails, date?: string) {
  const url = (name: string) => `/images/${folder}/${name}.webp`;
  // The cover and the next four photos form the desktop grid.
  const cover = {
    main_image: url(photos[0][0]),
    thumbnail_image: url('home'),
    ...(date && { date }),
  };

  return {
    id,
    cover,
    demo,
    images(createdAt: string): ListingImage[] {
      return photos.map(([name, caption, originalUrl], index) => ({
        id: `${id}-${name}`,
        listing_id: id,
        image_url: originalUrl ?? url(name),
        image_order: index + 1,
        caption,
        created_at: createdAt,
      }));
    },
  };
}

// The villa overlooks construction of the Great Pyramid during the Old Kingdom.
export const NILE_DATE = 'c. 2560 BCE';

// Keep the four existing full-resolution interiors in their original gallery order.
const atlantisId = 'cf84c7ff-aea0-49f3-ad12-3bc09a52326b';
const villaInteriors = `https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/${atlantisId}/display`;

export const galleries = {
  atlantis: gallery(atlantisId, 'atlantis', [
    ['landing', 'A curved marble staircase leading from the lagoon to the villa above the harbor'],
    ['bedroom', 'A canopy bed beside tall arched windows', `${villaInteriors}/v3-bedroom-ff514792f9.webp`],
    ['bath', 'Marble soaking tub beside a pool with a view of the sea', `${villaInteriors}/v3-spa-bathroom-77bf4eb70e.webp`],
    ['hall', 'Sweeping marble stairs and bronze railings in the entrance hall', `${villaInteriors}/v3-entrance-hall-5aa09dbf47.webp`],
    ['garden', 'A tiered fountain in the garden courtyard', `${villaInteriors}/v3-indoor-courtyard-234fafb2fd.webp`],
    ['loggia', 'Breakfast at an oval table between the fountain courtyard and the harbor'],
  ], {
    property_type: 'Entire Atlantean crystal villa', bedrooms: 3, beds: 4, baths: 2,
    full_description: 'Arrive by boat while Atlantis still stands above the waves. From the landing, follow the marble stairs up to the courtyard. Breakfast is on the terrace overlooking the harbor.',
  }),
  alexander: gallery('385e8c54-9458-4fc4-8482-4b2efe7efc2b', 'alexander-camp', [
    ['pavilion', 'An open linen pavilion pitched above the valley in the Persian hills'],
    ['cot', 'A traveling bed with a red wool cloak and woven floor mats'],
    ['field-table', 'Campaign maps spread across a folding table at the edge of the tent'],
    ['hearth', 'A cooking pot over the campfire with bread and herbs nearby'],
    ['horse', 'A view from the tent of a dark horse grazing by the stream'],
  ], {
    property_type: 'Royal campaign tent', bedrooms: 2, beds: 3, baths: 1,
    full_description: 'The pavilion opens onto the valley. Pull up a stool at the map table or walk down to the stream where the horses graze. Our whole camp can be packed before sunrise.',
  }),
  pandora: gallery('41f8401a-e8a8-42fa-9809-10604c91d274', 'pandora', [
    ['cloudhouse', 'A woven bridge leading to the bungalow among the Hallelujah Mountains'],
    ['nest', 'A suspended hammock bed beneath the woven canopy'],
    ['night', 'Bioluminescent leaves framing the floating mountains at dusk'],
    ['living', 'A curved seating area beneath a living tree in the gathering room'],
    ['spring', 'A mountain spring flowing into a sheltered stone bathing pool'],
    ['kitchen', 'The open kitchen with a spring-fed basin, a small hearth and a view of the mountains'],
  ], {
    property_type: 'Entire floating bungalow', bedrooms: 2, beds: 3, baths: 1,
    full_description: 'Cross the woven bridge to a bungalow nestled in the branches above the forest. A spring feeds the kitchen and bathing pool. At dusk the leaves beside the terrace begin to glow.',
  }),
  nile: gallery('32bb68c5-f89a-4a83-a8f3-90b712482575', 'nile-villa', [
    ['riverside', 'The whitewashed villa and its landing, with the unfinished pyramid in the distance'],
    ['chamber', 'A woven bed and curved wooden headrest beneath a painted frieze of geese'],
    ['porch', 'A square sail on the Nile seen from the shaded terrace'],
    ['garden', 'Blue water lilies and a shade tree in the walled courtyard'],
    ['oven', 'The outdoor baking hearth with clay bread molds and grain storage'],
  ], {
    property_type: 'Entire riverside villa', bedrooms: 3, beds: 4, baths: 2,
    full_description: 'Watch the Great Pyramid take shape from the riverbank. The sleeping chambers open onto a shaded garden where the household gathers for fresh bread in the morning.',
  }, NILE_DATE),
  lunar: gallery('a1b2c3d4-e5f6-7890-abcd-333333333333', 'lunar-hilton', [
    ['salon', 'A curved sofa and leather chairs facing Earth through the penthouse windows'],
    ['hotel', 'The Lunar Hilton built into a ridge with a six-wheeled rover by the entrance'],
    ['bedroom', 'A king bed with a burgundy throw overlooking the Sea of Tranquility'],
    ['bath', 'A stone soaking tub below a narrow window with a view of the lunar hills'],
    ['breakfast', 'The robot butler serving breakfast beside the dining nook and kitchen'],
    ['balcony', 'A telescope and two champagne glasses on the observation balcony facing Earth'],
  ], {
    property_type: 'Entire penthouse suite', bedrooms: 3, beds: 4, baths: 2,
    full_description: 'Wake up to a view of Earth from the top floor of the Lunar Hilton. After the robot butler brings breakfast, take the hotel’s original 2089 rover out across the Sea of Tranquility.',
  }),
  berlin: gallery('903e8b2c-dc8d-4d37-98f4-b98d1b250ae5', 'berlin-safehouse', [
    ['loft', 'A wireless radio and a green tiled stove in the attic above the bookshop'],
    ['sleeping', 'The bed and folded cots tucked under the sloping roof'],
    ['courtyard', 'A bicycle and laundry in the cobbled courtyard below the loft'],
    ['books', 'A typewriter by the courtyard window in the downstairs bookshop'],
    ['kitchen', 'The attic kitchen with an enamel stove and a small sink'],
  ], {
    property_type: 'Private loft', bedrooms: 1, beds: 3, baths: 1,
    full_description: 'The loft sits above a Berlin bookshop. Courtyard light reaches the table under the eaves during the day. At dusk the blackout curtains come down and the wireless comes on.',
  }),
  bermuda: gallery('a1b2c3d4-e5f6-7890-abcd-666666666666', 'bermuda-platform', [
    ['station', 'The rain-wet deck of the research station in the open Atlantic'],
    ['bunks', 'Crew bunks beside a round porthole'],
    ['laboratory', 'Seawater samples and a microscope on the laboratory bench'],
    ['radio', 'A lit radio desk and logbook overlooking a squall at dusk'],
    ['mess', 'Sunlight across the mess table and the open galley hatch'],
  ], {
    property_type: 'Entire research platform', bedrooms: 3, beds: 6, baths: 2,
    full_description: 'The crew takes water samples at first light. You can watch from the mess, then join the evening radio shift. The logbook already has an entry in your handwriting.',
  }),
  federation: gallery('a1b2c3d4-e5f6-7890-abcd-555555555555', 'federation-suite', [
    ['salon', 'The reception salon overlooking the Golden Gate Bridge and the Marin Headlands'],
    ['primary', 'The primary bedroom with a king bed and a view across San Francisco Bay'],
    ['terrace', 'The garden path below the planted roofs of the diplomatic residence'],
    ['council', 'Six seats around a round table facing the private courtyard garden'],
    ['bath', 'A green stone soaking tub overlooking a private fern garden'],
    ['guest', 'The second bedroom with a writing desk overlooking the campus at dusk'],
  ], {
    property_type: 'Entire diplomatic suite', bedrooms: 2, beds: 2, baths: 2,
    full_description: 'Watch the fog lift over the Golden Gate Bridge from your suite at Starfleet Academy. A garden path leads to a private room for six where visiting delegates meet between sessions.',
  }),
};

export const galleryById = new Map(Object.values(galleries).map(item => [item.id, item]));

export function withGalleryCover<T extends { id: string }>(listing: T): T {
  const local = galleryById.get(listing.id);
  return local ? { ...listing, ...local.cover } : listing;
}
