import type { Listing, ListingImage } from '../types/database';

type Photo = [name: string, caption: string];
type DemoDetails = Pick<Listing, 'property_type' | 'bedrooms' | 'beds' | 'baths' | 'full_description'>;

function gallery(
  id: string,
  folder: string,
  photos: [Photo, ...Photo[]],
  demo: DemoDetails,
  { date, sharedCover }: { date?: string; sharedCover?: boolean } = {}
) {
  const url = (name: string) => `/images/${folder}/${name}.webp`;
  // Six older listings keep their existing homepage assets in the shared covers directory.
  const cover = {
    main_image: sharedCover ? `/images/covers/${folder}.webp` : url(photos[0][0]),
    thumbnail_image: sharedCover ? `/images/covers/${folder}-home.webp` : url('home'),
    ...(date && { date }),
  };

  return {
    id,
    cover,
    demo,
    images(createdAt: string, listingId = id): ListingImage[] {
      return photos.map(([name, caption], index) => ({
        id: `${listingId}-${name}`,
        listing_id: listingId,
        image_url: index === 0 ? cover.main_image : url(name),
        image_order: index + 1,
        caption,
        created_at: createdAt,
      }));
    },
  };
}

// The villa overlooks construction of the Great Pyramid during the Old Kingdom.
export const NILE_DATE = 'c. 2560 BCE';

const atlantisId = 'cf84c7ff-aea0-49f3-ad12-3bc09a52326b';

export const galleries = {
  atlantis: gallery(atlantisId, 'atlantis', [
    ['landing', 'Marble steps leading from the water to the villa’s shaded arcades'],
    ['bedroom', 'A canopy bed beside tall arched windows'],
    ['bath', 'Marble soaking tub beside a pool with a view of the sea'],
    ['hall', 'Sweeping marble stairs and bronze railings in the entrance hall'],
    ['garden', 'A tiered fountain in the garden courtyard'],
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
  }, { date: NILE_DATE }),
  lunar: gallery('a1b2c3d4-e5f6-7890-abcd-333333333333', 'lunar-hilton', [
    ['salon', 'A leather chair by the penthouse window with Earth above the lunar horizon'],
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
    ['loft', 'A writing table and green tiled stove under the eaves of the bookshop'],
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
  agra: gallery('bdf429ac-9274-44e1-9986-b43dcffe87e9', 'agra', [
    ['cover', 'The marble arches and carved screens of the riverside arcade'],
    ['bedroom', 'Silk canopy and bolsters in the marble bedchamber'],
    ['salon', 'A private sitting room behind the carved screen'],
    ['bath', 'Water spilling into the stone bath of the hammam'],
    ['kitchen', 'A cook’s courtyard with bread on the griddle'],
    ['balcony', 'The red ramparts and Yamuna below the marble balcony'],
  ], {
    property_type: 'Private marble suite', bedrooms: 1, beds: 1, baths: 1,
    full_description: 'The cool side of Agra Fort faces the river. Pull the screen closed for a nap after the hammam, or watch the marble arrive by boat. The emperor is still deciding on a completion date.',
  }, { sharedCover: true }),
  mars: gallery('10b2efa4-819b-4a10-99a0-1f5dc580b080', 'mars', [
    ['cover', 'A pressure hatch and rover on the flank of Olympus Mons'],
    ['bedroom', 'Two zero-G sleep pods with adjustable restraints'],
    ['dome', 'The commons inside the observation dome'],
    ['wash', 'A closed-loop wash station beside the airlock'],
    ['galley', 'Crew galley with a tray of greenhouse greens'],
    ['desk', 'The communications desk inside the pressure hull'],
    ['rover', 'A pressurized rover parked beside the habitat'],
  ], {
    property_type: 'Space pod', bedrooms: 1, beds: 2, baths: 1,
    full_description: 'Breakfast comes from the greenhouse. The rover keys are by the airlock. Take a good look at Olympus Mons before you head out. It’s very easy to lose sight of a mountain you’re standing on.',
  }, { sharedCover: true }),
  titanic: gallery('0580d737-156f-49ea-abcb-621797f493cf', 'titanic', [
    ['cover', 'The Titanic on the open Atlantic'],
    ['bedroom', 'A brass reading lamp above the mahogany bed'],
    ['salon', 'First-class sitting room with a view of the Atlantic'],
    ['bath', 'An enamel bath and separate marble washstand'],
    ['dining', 'Tables set for dinner in the first-class dining saloon'],
    ['corridor', 'The first-class corridor to the grand staircase'],
    ['promenade', 'Deck chairs beneath the lifeboats on the promenade'],
  ], {
    property_type: 'First-class stateroom', bedrooms: 1, beds: 1, baths: 1,
    full_description: 'Your suite has a private sitting room and a promenade lined with deck chairs just outside. The steward can bring tea to the cabin. In this timeline, we do reach New York.',
  }, { sharedCover: true }),
  tokyo: gallery('a7c3e8f1-5b2d-4a9e-8c6f-3d1e7b4a2c5f', 'tokyo', [
    ['cover', 'Warm wood paneling and a CRT television high above the city'],
    ['bedroom', 'The sleeping platform beside the rain-streaked window'],
    ['arcade', 'Arcade cabinets next to the capsule building entrance'],
    ['bath', 'A small Japanese unit bath behind the sliding door'],
    ['kitchen', 'Breakfast in the narrow kitchenette'],
    ['stereo', 'The record player and working CRT television'],
  ], {
    property_type: 'Private capsule', bedrooms: 1, beds: 1, baths: 1,
    full_description: 'Take the lift above the arcade for a quiet night in parallel Tokyo. The turntable works, the kettle is full and the rain against the window is in stereo.',
  }, { sharedCover: true }),
  area51: gallery('a1b2c3d4-e5f6-7890-abcd-777777777777', 'area51', [
    ['cover', 'A barracks building beside the perimeter fence at Groom Lake'],
    ['bedroom', 'Two military bunks in the enlisted quarters'],
    ['lounge', 'Lounge with a black-and-white television'],
    ['wash', 'Communal washroom with enamel basins'],
    ['mess', 'Breakfast trays and coffee urns in the mess hall'],
    ['airfield', 'A dry lake and hangars beyond the perimeter fence'],
  ], {
    property_type: 'Military barracks', bedrooms: 2, beds: 4, baths: 1,
    full_description: 'Two bunk rooms share a washroom and a television lounge. Coffee starts at 0600 in the mess hall. The view beyond the fence depends on your clearance.',
  }, { sharedCover: true }),
  lascaux: gallery('a1b2c3d4-e5f6-7890-abcd-888888888888', 'lascaux', [
    ['cover', 'The sheltered limestone ledge overlooking the valley'],
    ['bedroom', 'Reindeer hides over a bed of grass in the shelter'],
    ['paintings', 'Horses and aurochs on the limestone wall'],
    ['river', 'A quiet spot to wash beside the river'],
    ['hearth', 'A meal cooking on hot stones by the hearth'],
    ['valley', 'The valley and its herds below the cave'],
  ], {
    property_type: 'Limestone shelter', bedrooms: 1, beds: 1, baths: 0,
    full_description: 'Sleep on soft hides near the mouth of the cave. The river is a short walk downhill, and dinner cooks on hot stones. Please leave the walls to the resident artists.',
  }, { sharedCover: true }),
};

export const galleryById = new Map(Object.values(galleries).map(item => [item.id, item]));

export function withGalleryCover<T extends { id: string }>(listing: T): T {
  const cover = galleryById.get(listing.id)?.cover;
  return cover ? { ...listing, ...cover } : listing;
}
