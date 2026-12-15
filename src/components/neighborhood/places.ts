// The unit space is 760 by 506 2/3. Coordinates refer to the full map, never a viewport.
export type MapId =
  | 'pandora'
  | 'mars'
  | 'moon'
  | 'nyc'
  | 'nile'
  | 'bay'
  | 'titanic'
  | 'atlantis'
  | 'bermuda'
  | 'persia'
  | 'agra'
  | 'tokyo'
  | 'berlin'
  | 'area'
  | 'lascaux';
type XY = [number, number];
type Side = 'top' | 'left' | 'right' | 'bottom';
export type Label = [
  name: string,
  x: number,
  y: number,
  kind: 'area' | 'water' | 'road' | 'minor',
  angle?: number,
  minZoom?: number,
];
const place = (
  name: string,
  x: number,
  y: number,
  icon: string,
  ride: string,
  note: string,
  via: XY[] = [],
  side: Side = 'bottom'
) => ({ name, x, y, icon, ride, note, via, side });

const local = (
  name: string,
  x: number,
  y: number,
  icon: string,
  area: string,
  note: string,
  minZoom: number,
  side: Side = 'bottom'
) => ({ ...place(name, x, y, icon, area, note, [], side), minZoom });
export type Place = ReturnType<typeof place> & { minZoom?: number };
export type Neighborhood = {
  id: MapId;
  title: string;
  cover?: string;
  location: string;
  year: string;
  home: XY;
  transport: string;
  layer: string;
  color: string;
  trail: string;
  meters: number;
  intro: string;
  points: Place[];
  labels: Label[];
};
export const neighborhoods: Neighborhood[] = [
  {
    id: 'pandora',
    cover: '/images/pandora/home.webp',
    title: 'Floating Mountain Bungalow',
    location: 'Hallelujah Mountains, Pandora',
    year: '2154 CE',
    home: [374, 235],
    transport: 'bird',
    layer: 'Ikran routes',
    color: '#24695a',
    trail: '#126151',
    meters: 2.1,
    intro:
      'Vine bridges connect the nearest peaks. For the higher islands, meet your ikran at the edge of the forest.',
    points: [
      place(
        'Ikran Rookery',
        622,
        169,
        'bird',
        '4 min by ikran',
        'The morning flights leave from the high ledge overlooking the gorge.',
        [
          [396, 167],
          [511, 123],
        ],
        'left'
      ),
      place(
        'Spirit Grove',
        143,
        187,
        'flower-lotus',
        '6 min by ikran',
        'Look for the first woodsprites along the forest edge just before dusk.',
        [
          [310, 154],
          [217, 159],
        ],
        'top'
      ),
      place(
        'Cloud Falls',
        516,
        363,
        'waves',
        '5 min by ikran',
        'From the lower ridge you can see water falling past three levels of forest.',
        [
          [478, 265],
          [532, 326],
        ],
        'top'
      ),
      place(
        'Canopy Bridge',
        241,
        215,
        'bridge',
        '8 min on foot',
        'Follow the white trail from the bungalow to the woven crossing. The lower span sways in the mist.',
        [
          [332, 228],
          [281, 236],
          [262, 211],
        ],
        'left'
      ),
      place(
        'East Landing',
        605,
        264,
        'compass',
        '7 min by ikran',
        'Arrivals from the eastern forest set down on the open grass above the cliffs.',
        [
          [467, 300],
          [557, 285],
        ],
        'left'
      ),
      place(
        'Sky Arch',
        175,
        339,
        'mountains',
        '9 min by ikran',
        'A high pass between the two northern islands. Look down through the mist for the river.',
        [
          [318, 289],
          [270, 345],
        ],
        'top'
      ),
      local(
        'Treetop Lookout',
        410,
        66,
        'binoculars',
        'Pandora',
        'A break in the canopy opens toward the River of Souls.',
        1.28,
        'top'
      ),
      local(
        'Rain Pool',
        452,
        237,
        'drop',
        'Pandora',
        'Spring water collects in a shallow basin near the edge of the island.',
        1.28,
        'top'
      ),
      local(
        'Vine Landing',
        281,
        327,
        'signpost',
        'Pandora',
        'The crossing begins under a low arch of woven roots.',
        1.28,
        'top'
      ),
      local(
        'East Span',
        535,
        144,
        'bridge',
        'Pandora',
        'Look down through the planks to see the cloud forest.',
        1.28,
        'top'
      ),
      local(
        'Orchid Hollow',
        299,
        214,
        'flower',
        'Pandora',
        'Look for clusters of pale flowers beneath the old canopy.',
        1.28,
        'top'
      ),
      local(
        'Bungalow Steps',
        364,
        255,
        'stairs',
        'Pandora',
        'Follow the steps cut into the roots up to your porch.',
        2.06,
        'top'
      ),
      local(
        'Hammock Grove',
        406,
        202,
        'tree',
        'Pandora',
        'The softest sleeping nets hang between the two broad trunks.',
        2.06,
        'top'
      ),
      local(
        'Moss Garden',
        431,
        296,
        'leaf',
        'Pandora',
        'Look for the first flicker of blue here at dusk.',
        2.06,
        'top'
      ),
      local(
        'Spring Crossing',
        498,
        313,
        'waves',
        'Pandora',
        'The little stream passes under a bridge made of roots.',
        2.06,
        'top'
      ),
      local(
        'Landing Ledge',
        555,
        287,
        'bird',
        'Ikran Rookery',
        'Keep the ledge clear for returning ikran.',
        1.96,
        'top'
      ),
      local(
        'Seed Tree',
        176,
        159,
        'plant',
        'Spirit Grove',
        'Woodsprites collect along the lower branches.',
        1.96,
        'top'
      ),
      local(
        'Mist Pool',
        510,
        347,
        'drop',
        'Cloud Falls',
        'The waterfall disappears into a pool of mist.',
        1.96,
        'top'
      ),
      local(
        'Trail Fork',
        350,
        218,
        'signpost',
        'Canopy Bridge',
        'The higher trail leads back to the bungalow.',
        1.96,
        'top'
      ),
      local(
        'Wind Shelf',
        615,
        214,
        'wind',
        'East Landing',
        'The updraft rises from the gorge.',
        1.96,
        'top'
      ),
      local(
        'North Perch',
        653,
        142,
        'bird',
        'Sky Arch',
        'A resting place above the clouds.',
        1.96,
        'top'
      ),
      local(
        'Wind Chimes',
        308,
        293,
        'wind',
        'Pandora',
        'The reeds sound a little different each time a wing brushes by.',
        1.28,
        'top'
      ),
      local(
        'Rookery Trail',
        583,
        149,
        'footprints',
        'Pandora',
        'Look for the woven rope at the start of the trail.',
        2.06,
        'top'
      ),
      local(
        'Cliff Garden',
        431,
        376,
        'flower',
        'Pandora',
        'Rock orchids grow in a long crack along the cliff.',
        2.06,
        'top'
      ),
      local(
        'Tether Post',
        261,
        206,
        'signpost',
        'Pandora',
        'A post on the high side of the rookery marks the meeting point.',
        2.06,
        'top'
      ),
    ],
    labels: [
      ['Hallelujah Mountains', 376, 110, 'area', -6],
      ['Cloud Forest', 658, 352, 'area', -16],
      ['Vine Bridge', 247, 351, 'minor', -22, 1.32],
      ['Upper Pool', 457, 254, 'water', -22, 1.8],
      ['The Narrows', 240, 146, 'water', 64, 1.35],
      ['Bungalow Clearing', 382, 279, 'minor', -13, 1.7],
      ['North Crossing', 532, 137, 'minor', 5, 1.5],
    ],
  },
  {
    id: 'mars',
    cover: '/images/neighborhoods/mars-stay.webp',
    title: 'Mars Colony Pod',
    location: 'Olympus Mons, Mars',
    year: '2050 CE',
    home: [382, 235],
    transport: 'jeep',
    layer: 'Rover routes',
    color: '#95412b',
    trail: '#91362a',
    meters: 1.55,
    intro:
      'Your pod sits on the southeast flank of Olympus Mons. West of the habitat, the dishes track Phobos and Deimos. To the east, the launch crew refuels the next shuttle.',
    points: [
      place(
        'Observation Dome',
        146,
        160,
        'telescope',
        '4 min by rover',
        'The dome faces uphill toward the summit of Olympus Mons. Dusk is the best time to see the blue sunset.',
        [
          [318, 243],
          [274, 230],
          [211, 185],
        ],
        'right'
      ),
      place(
        'Lava Tubes',
        540,
        338,
        'mountains',
        '4 min by rover',
        'The dark pit is a skylight where the roof of an ancient lava tube gave way. The rover stops back from the edge.',
        [
          [450, 243],
          [482, 285],
          [505, 322],
        ],
        'left'
      ),
      place(
        'Greenhouse 3',
        255,
        295,
        'plant',
        '2 min by rover',
        'The third greenhouse grows herbs for the colony kitchen beneath a clear pressure shell.',
        [
          [316, 245],
          [292, 261],
        ],
        'left'
      ),
      place(
        'Solar Field',
        534,
        144,
        'sun',
        '3 min by rover',
        'Rows of collectors track the sun across the flat northern shelf.',
        [
          [451, 232],
          [469, 195],
          [481, 151],
        ],
        'right'
      ),
      place(
        'Satellite Array',
        155,
        354,
        'radio',
        '5 min by rover',
        'The two dishes relay messages through satellites over Tharsis. The crew posts the next passes of both moons, Phobos and Deimos.',
        [
          [313, 245],
          [282, 257],
          [200, 269],
          [195, 300],
          [178, 334],
        ],
        'right'
      ),
      place(
        'Rover Depot',
        576,
        395,
        'jeep',
        '5 min by rover',
        'Three surface rovers park in a row just beyond the lava flow. Look for their paired tracks leading back to the habitat.',
        [
          [454, 242],
          [479, 318],
          [496, 358],
          [535, 394],
        ],
        'top'
      ),
      place(
        'Launch Pad',
        604,
        228,
        'rocket-launch',
        '4 min by rover',
        'The return shuttle stands inside the landing circle. Its propellant tanks line the eastern edge of the pad.',
        [
          [447, 240],
          [500, 258],
          [571, 246],
        ],
        'top'
      ),
      local(
        'Habitat Two',
        334,
        220,
        'house',
        'Mars',
        'The first pressure tunnel connects this habitat with the main hub.',
        1.28,
        'top'
      ),
      local(
        'West Crossing',
        293,
        241,
        'signpost',
        'Mars',
        'Rover tracks divide toward the ridge and the greenhouse.',
        1.28,
        'top'
      ),
      local(
        'Science Annex',
        417,
        247,
        'flask',
        'Mars',
        'Recent samples are on display beside the lab window.',
        1.28,
        'top'
      ),
      local(
        'Basalt Hollow',
        479,
        421,
        'mountains',
        'Mars',
        'Look for the dark line where two ancient flows meet.',
        1.28,
        'top'
      ),
      local(
        'North Airlock',
        355,
        201,
        'door',
        'Mars',
        'A small gauge shows when the doors are ready.',
        2.06,
        'top'
      ),
      local(
        'Power Station',
        566,
        177,
        'sun',
        'Mars',
        'Dust brushes sweep the panels each morning.',
        2.06,
        'top'
      ),
      local(
        'South Airlock',
        374,
        283,
        'door',
        'Mars',
        'Morning excursions leave from the lower door.',
        2.06,
        'top'
      ),
      local(
        'Rover Court',
        425,
        271,
        'jeep',
        'Mars',
        'A covered walkway leads to the short-range rovers.',
        2.06,
        'top'
      ),
      local(
        'Telescope Terrace',
        165,
        163,
        'telescope',
        'Observation Dome',
        'The ridge keeps the lights of the settlement out of view.',
        1.96,
        'top'
      ),
      local(
        'Basalt Arch',
        511,
        341,
        'mountains',
        'Lava Tubes',
        'Look for a narrow gap in the wall of the ancient lava flow.',
        1.96,
        'top'
      ),
      local(
        'Herb Beds',
        228,
        303,
        'plant',
        'Greenhouse 3',
        'The kitchen saves the last few leaves of basil for supper.',
        1.96,
        'top'
      ),
      local(
        'Panel Row 4',
        542,
        164,
        'sun',
        'Solar Field',
        'One row still uses the first-generation mounts.',
        1.96,
        'top'
      ),
      local(
        'Radio Hut',
        175,
        373,
        'radio',
        'Satellite Array',
        'An old call sign is painted on the cabin door.',
        1.96,
        'top'
      ),
      local(
        'Charging Bay',
        599,
        403,
        'battery-charging',
        'Rover Depot',
        'Return the long-range rover here after a day in the basin.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Olympus Mons', 305, 115, 'area', -17],
      ['Lava Front', 439, 427, 'minor', -23],
      ['Western Scarp', 110, 92, 'minor', -29, 1.25],
      ['Tharsis', 662, 311, 'area', -30, 1.22],
      ['Habitat Ring', 396, 318, 'area', 0, 1.55],
      ['Service Track', 465, 206, 'road', -71, 1.75],
      ['Power Station', 531, 107, 'minor', 0, 1.8],
      ['Launch Complex', 620, 276, 'area', 0, 1.6],
    ],
  },
  {
    id: 'moon',
    cover: '/images/lunar-hilton/home.webp',
    title: 'Lunar Hilton Penthouse',
    location: 'Sea of Tranquility, Moon',
    year: '2156 CE',
    home: [383, 243],
    transport: 'jeep',
    layer: 'Rover routes',
    color: '#505886',
    trail: '#514597',
    meters: 1.15,
    intro:
      'The Lunar Hilton looks out over the Sea of Tranquility. Follow the rover tracks to the Apollo 11 viewing area, or stop at the motor pool for a closer look at the hotel’s lunar rovers.',
    points: [
      place(
        'Tranquility Base',
        164,
        196,
        'flag',
        '4 min by rover',
        'See the Apollo 11 landing site from the viewing platform just beyond the original footprints.',
        [
          [327, 226],
          [283, 200],
          [230, 183],
          [188, 194],
        ],
        'right'
      ),
      place(
        'Satellite Dish',
        571,
        312,
        'radio',
        '4 min by rover',
        'The dish turns slowly to follow a relay satellite over the plain. Earth hangs almost still above the horizon.',
        [
          [431, 280],
          [483, 299],
          [536, 306],
        ],
        'top'
      ),
      place(
        'Lunar Rovers',
        238,
        344,
        'jeep',
        '3 min by rover',
        'The two low, wide vehicles outside the garages carry guests across the basalt plain.',
        [
          [332, 267],
          [310, 290],
          [284, 335],
          [261, 348],
        ],
        'top'
      ),
      place(
        'Lunar Shuttle',
        573,
        151,
        'rocket-launch',
        '4 min by rover',
        'The hotel shuttle meets incoming flights on the north pad, a short drive from the penthouse.',
        [
          [445, 221],
          [485, 178],
          [535, 166],
        ],
        'left'
      ),
      place(
        'Solar Array',
        645,
        153,
        'sun',
        '5 min by rover',
        'These panels feed the reserve grid that keeps the hotel running through the lunar night.',
        [
          [444, 219],
          [490, 178],
          [541, 169],
          [595, 170],
        ],
        'left'
      ),
      place(
        'Rim Station',
        320,
        157,
        'radio',
        '2 min by rover',
        'The research crew measures the temperature difference between the sun and shadow sides of the crater.',
        [
          [338, 220],
          [316, 196],
        ],
        'right'
      ),
      local(
        'Apollo Gift Shop',
        205,
        343,
        'storefront',
        'Rover Station',
        'The ice cream still comes in foil pouches. The shop closes at eight, Moon Standard Time.',
        1.28,
        'top'
      ),
      local(
        'Hydroponic Garden',
        434,
        257,
        'plant',
        'Moon',
        'Young greens grow under lamps on the lower level.',
        1.28,
        'top'
      ),
      local(
        'Quiet Crater',
        399,
        345,
        'moon',
        'Moon',
        'The rim hides the hotel lights during the long night.',
        1.28,
        'top'
      ),
      local(
        'Sample Lab',
        343,
        242,
        'flask',
        'Moon',
        'Look through the glass at the trays of lunar basalt.',
        1.28,
        'top'
      ),
      local(
        'Airlock B',
        384,
        209,
        'door',
        'Moon',
        'Guests leave pressure suits on the outer side of this door.',
        2.06,
        'top'
      ),
      local(
        'Orbit Café',
        416,
        238,
        'coffee',
        'Moon',
        'Order your coffee with a lid for the walk back.',
        2.06,
        'top'
      ),
      local(
        'Suit Room',
        359,
        263,
        'coat-hanger',
        'Moon',
        'The attendant fits gloves before each excursion.',
        2.06,
        'top'
      ),
      local(
        'Earth Lounge',
        400,
        268,
        'armchair',
        'Moon',
        'The blue Earth hangs above a silver horizon.',
        2.06,
        'top'
      ),
      local(
        'Viewing Deck',
        188,
        203,
        'binoculars',
        'Tranquility Base',
        'A low platform keeps visitors clear of the original prints.',
        1.96,
        'top'
      ),
      local(
        'Scope 02',
        556,
        333,
        'telescope',
        'Satellite Dish',
        'Turn the focus ring to see the clouds over Earth.',
        1.96,
        'top'
      ),
      local(
        'Post Office',
        202,
        354,
        'envelope',
        'Apollo Gift Shop',
        'Pick up a lunar postmark.',
        1.96,
        'top'
      ),
      local(
        'Arrivals',
        556,
        164,
        'suitcase',
        'Lunar Shuttle',
        'Crew members meet every incoming flight.',
        1.96,
        'top'
      ),
      local(
        'Power House',
        620,
        163,
        'sun',
        'Solar Array',
        'The batteries here carry the hotel through the night.',
        1.96,
        'top'
      ),
      local(
        'Survey Mast',
        336,
        148,
        'radio',
        'Rim Station',
        'The instruments record changes in the regolith.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Mare Tranquillitatis', 371, 88, 'area', -9],
      ['Little West Crater', 225, 231, 'minor', -5],
      ['West Crater', 94, 129, 'minor', -30, 1.3],
      ['South Rim', 635, 412, 'minor', -34],
      ['Rover Tracks', 306, 307, 'road', -44, 1.28],
      ['Lunar Hilton', 387, 191, 'area', 0, 1.55],
      ['Shuttle Approach', 489, 178, 'road', -14, 1.9],
    ],
  },
  {
    id: 'nyc',
    cover: '/images/manhattan-loft/home.webp',
    title: 'Monica’s Apartment',
    location: 'Greenwich Village, New York, United States',
    year: '1995',
    home: [380, 253.33],
    transport: 'person-simple-walk',
    layer: 'Walking routes',
    color: '#285b6d',
    trail: '#1e5f74',
    meters: 4,
    intro:
      'Start at Bedford and Grove, browse the record shops on Bleecker Street, then head to Washington Square. Save a subway token for the ride home.',
    points: [
      place(
        'Washington Square Park',
        544,
        297,
        'tree',
        '12 min walk',
        'Head east along Grove and Waverly Place toward the marble arch. The chess tables are on the southwest corner.',
        [
          [411, 240],
          [441, 228],
          [458, 217],
          [472, 226],
          [494, 240],
          [525, 260],
        ],
        'top'
      ),
      place(
        'Christopher St Pier',
        246,
        259,
        'waves',
        '8 min walk',
        'Walk west to the Hudson waterfront for a view across to New Jersey.',
        [
          [371, 234],
          [337, 242],
          [287, 253],
          [280, 255],
        ],
        'top'
      ),
      place(
        'Central Perk',
        424,
        325,
        'coffee',
        '6 min walk',
        'Try your luck with the orange couch after a morning stroll down Bedford Street. The café is fictional.',
        [
          [388, 270],
          [404, 309],
          [413, 325],
        ],
        'top'
      ),
      place(
        'West 4 St Station',
        495,
        239,
        'train',
        '8 min walk',
        'The Sixth Avenue entrance connects the Village to Midtown. In 1995, you can still pay with a token.',
        [
          [411, 240],
          [441, 228],
          [458, 217],
          [472, 226],
        ],
        'top'
      ),
      place(
        'The Stonewall Inn',
        452,
        216,
        'pint-glass',
        '5 min walk',
        'The Christopher Street landmark sits across from the small triangular park.',
        [
          [411, 240],
          [441, 228],
        ],
        'top'
      ),
      place(
        'Bleecker Street',
        389,
        170,
        'music-notes',
        '6 min walk',
        'Take Grove to Bleecker and turn north for shops and cafés in the Village.',
        [
          [411, 240],
          [405, 227],
          [395, 192],
        ],
        'top'
      ),
      local(
        'Cherry Lane Theatre',
        363,
        287,
        'mask-happy',
        'New York',
        'A small stage on Commerce Street, a short walk from the apartment.',
        1.28,
        'bottom'
      ),
      local(
        'White Horse Tavern',
        328,
        168,
        'pint-glass',
        'New York',
        'The Hudson Street tavern has been serving the Village since 1880.',
        1.28,
        'bottom'
      ),
      local(
        'Jefferson Market',
        474,
        180,
        'books',
        'New York',
        'The former courthouse now holds a branch of the public library.',
        1.28,
        'bottom'
      ),
      local(
        'The Village Vanguard',
        417,
        137,
        'music-notes',
        'New York',
        'Down the stairs on Seventh Avenue South, the first set starts after dark.',
        1.28,
        'bottom'
      ),
      local(
        'Film Forum',
        444,
        369,
        'film-reel',
        'New York',
        'Look for the paper listings outside the West Houston Street cinema.',
        1.28,
        'bottom'
      ),
      local(
        'Chumley’s',
        371,
        237,
        'pint-glass',
        'New York',
        'The unmarked Bedford Street entrance is easy to miss.',
        2.06,
        'bottom'
      ),
      local(
        'Grove Court',
        352,
        266,
        'park',
        'New York',
        'Look through the iron gate at a row of brick houses.',
        2.06,
        'bottom'
      ),
      local(
        'One If by Land',
        399,
        282,
        'fork-knife',
        'New York',
        'A tucked-away carriage house on Barrow Street.',
        2.06,
        'bottom'
      ),
      local(
        'Record Shop',
        414,
        231,
        'vinyl-record',
        'New York',
        'Flip through the bins for a New York souvenir.',
        2.06,
        'bottom'
      ),
      local(
        'Washington Arch',
        552,
        272,
        'columns',
        'Washington Square Park',
        'The marble arch marks the north end of Washington Square.',
        1.96,
        'right'
      ),
      local(
        'Pier Entrance',
        275,
        256,
        'waves',
        'Christopher St Pier',
        'The old pier reaches out over the Hudson.',
        1.96,
        'right'
      ),
      local(
        'Orange Couch',
        408,
        332,
        'armchair',
        'Central Perk',
        'It looks like nobody has claimed the couch this morning.',
        1.96,
        'left'
      ),
      local(
        'Jazz Club',
        480,
        257,
        'music-notes',
        'West 4 St Station',
        'Listen for a trumpet through the open door.',
        1.96,
        'left'
      ),
      local(
        'Christopher Park',
        438,
        227,
        'tree',
        'The Stonewall Inn',
        'A small shaded triangle just across from the inn.',
        1.96,
        'left'
      ),
      local(
        'West 11th Corner',
        367,
        178,
        'storefront',
        'Bleecker Street',
        'A tiny corner storefront near West 11th Street.',
        1.96,
        'left'
      ),
    ],
    labels: [
      ['West Village', 339, 196, 'area', -5],
      ['Greenwich Village', 580, 198, 'area', 6],
      ['Hudson River', 103, 240, 'water', -78],
      ['South Village', 497, 369, 'area', 10],
      ['NoHo', 658, 362, 'area'],
      ['Chelsea', 501, 57, 'area'],
      ['SoHo', 525, 464, 'area'],
      ['Union Square', 676, 118, 'area'],
      ['West St', 280, 205, 'road', -85],
      ['W Houston St', 349, 355, 'road', 7],
      ['Hudson St', 351, 314, 'road', -84],
      ['Perry St', 349, 182, 'road', -10],
      ['W 10th St', 321, 226, 'road', -11],
      ['Broadway', 662, 296, 'road', -59],
      ['6th Ave', 544, 151, 'road', -61],
      ['7th Ave S', 458, 170, 'road', -66],
      ['W 14th St', 581, 128, 'road', 29],
      ['Bleecker St', 511, 372, 'road', 33],
      ['Barrow St', 320, 270, 'road', 7],
      ['Bedford St', 404, 310, 'road', 60, 1.5],
      ['Washington Pl', 591, 320, 'road', 33, 1.32],
      ['Grove St', 410, 240, 'road', -23, 1.7],
      ['W 4th St', 463, 259, 'road', 46, 1.38],
      ['Christopher St', 365, 235, 'road', -11, 1.85],
      ['6th Ave', 468, 284, 'road', -59, 1.3],
      ['Waverly Pl', 513, 253, 'road', 32, 1.65],
      ['Jane St', 331, 111, 'road', -8, 1.23],
      ['Prince St', 585, 425, 'road', 34, 1.12],
    ],
  },
  {
    id: 'nile',
    cover: '/images/nile-villa/home.webp',
    title: 'Nile Villa',
    location: 'Giza Plateau, Old Kingdom Egypt',
    year: 'c. 2560 BCE',
    home: [374, 192],
    transport: 'sailboat',
    layer: 'Local routes',
    color: '#79512b',
    trail: '#8a4d20',
    meters: 2.5,
    intro:
      'A narrow canal links the villa to Khufu’s harbor. At sunrise, crews unload stone at the foot of the causeway.',
    points: [
      place(
        'Khufu’s Pyramid',
        124,
        197,
        'pyramid',
        '12 min on foot',
        'Follow the causeway uphill to the Great Pyramid. In the morning the shadow falls across the western edge of the plateau.',
        [
          [365, 228],
          [336, 241],
          [309, 239],
          [288, 257],
          [183, 241],
        ],
        'top'
      ),
      place(
        'River Landing',
        518,
        251,
        'sailboat',
        '6 min on foot',
        'The boatmen tie up along the sheltered bank, where the village path meets the Nile.',
        [
          [401, 216],
          [399, 251],
          [454, 257],
        ],
        'top'
      ),
      place(
        'Date Grove',
        329,
        343,
        'tree-palm',
        '6 min on foot',
        'The path south threads between irrigation ditches and shady stands of date palms.',
        [
          [352, 229],
          [333, 278],
          [339, 307],
        ],
        'top'
      ),
      place(
        'Stone Harbor',
        313,
        259,
        'anchor',
        '4 min on foot',
        'Stone barges turn in the basin at the eastern foot of the causeway.',
        [
          [351, 224],
          [335, 235],
          [316, 239],
        ],
        'top'
      ),
      place(
        'Reed Island',
        550,
        326,
        'plant',
        '10 min by boat',
        'Ask a local boatman to take you through the quiet channel beside the island.',
        [
          [402, 228],
          [402, 257],
          [478, 257],
          [527, 259],
          [525, 307],
        ],
        'top'
      ),
      place(
        'Bakers’ Village',
        165,
        348,
        'bread',
        '11 min on foot',
        'Follow the floodplain path to the courtyard ovens for warm emmer bread.',
        [
          [313, 227],
          [256, 267],
          [234, 320],
        ],
        'top'
      ),
      local(
        'Canal Steps',
        385,
        259,
        'stairs',
        'Giza',
        'Water jars stand in the shade at the lower landing.',
        1.28,
        'top'
      ),
      local(
        'Flax Fields',
        464,
        199,
        'plant',
        'Giza',
        'Watch the stems turn gold before harvest.',
        1.28,
        'top'
      ),
      local(
        'Papyrus Bank',
        515,
        306,
        'leaf',
        'Giza',
        'The reeds make a sheltered edge along the Nile.',
        1.28,
        'top'
      ),
      local(
        'Potters’ Court',
        199,
        338,
        'fire',
        'Giza',
        'Clay pots dry in long rows beside the ovens.',
        1.28,
        'top'
      ),
      local(
        'Palm Court',
        352,
        178,
        'tree-palm',
        'Giza',
        'Shade from the tallest date palms reaches the porch after noon.',
        2.06,
        'top'
      ),
      local(
        'Bread Oven',
        344,
        221,
        'bread',
        'Giza',
        'The last batch of flat loaves is ready at midday.',
        2.06,
        'top'
      ),
      local(
        'Linen Store',
        392,
        164,
        'basket',
        'Giza',
        'Fresh linen is folded into shallow reed baskets.',
        2.06,
        'top'
      ),
      local(
        'Garden Pool',
        356,
        202,
        'drop',
        'Giza',
        'A little channel replenishes the garden after the flood.',
        2.06,
        'top'
      ),
      local(
        'East Terrace',
        179,
        241,
        'columns',
        'Khufu’s Pyramid',
        'The terraces look down the causeway toward the floodplain.',
        1.96,
        'top'
      ),
      local(
        'Mooring Steps',
        514,
        270,
        'sailboat',
        'River Landing',
        'The shallow steps disappear at high water.',
        1.96,
        'top'
      ),
      local(
        'Harvest Court',
        311,
        328,
        'basket',
        'Date Grove',
        'Fresh dates are laid on woven palm mats.',
        1.96,
        'top'
      ),
      local(
        'Boat Basin',
        300,
        255,
        'anchor',
        'Stone Harbor',
        'Stone barges turn in the basin before unloading.',
        1.96,
        'top'
      ),
      local(
        'Heron Bank',
        564,
        391,
        'bird',
        'Reed Island',
        'Watch for white birds at the edge of the reeds.',
        1.96,
        'top'
      ),
      local(
        'Millstones',
        150,
        362,
        'bread',
        'Bakers’ Village',
        'Emmer is ground here every morning.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Giza Plateau', 107, 129, 'area', -9],
      ['Nile', 620, 293, 'water', 76],
      ['Floodplain', 438, 112, 'area', -6],
      ['Causeway', 239, 244, 'road', 7, 1.25],
      ['Khufu Branch', 457, 275, 'water', -1, 1.7],
      ['West Bank', 485, 352, 'minor', -72, 1.55],
      ['Villa Gardens', 368, 231, 'minor', 1, 2],
      ['Eastern Cemetery', 191, 178, 'minor', 0, 1.8],
    ],
  },
  {
    id: 'bay',
    cover: '/images/federation-suite/home.webp',
    title: 'Federation Ambassador Suite',
    location: 'The Presidio, San Francisco, Earth',
    year: '2364 CE',
    home: [354, 307],
    transport: 'tram',
    layer: 'Shuttle lines',
    color: '#285b74',
    trail: '#286884',
    meters: 6,
    intro:
      'An electric shuttle links the diplomatic gardens with the waterfront. For the best bridge view, get off at the last stop along the bluffs.',
    points: [
      place(
        'Golden Gate Overlook',
        243,
        151,
        'bridge',
        '7 min by shuttle',
        'Look north over the old bridge from the bluff near Fort Point. The towers often break through the early fog.',
        [
          [369, 256],
          [358, 221],
          [275, 209],
          [237, 190],
        ],
        'top'
      ),
      place(
        'Crissy Field',
        459,
        210,
        'waves',
        '5 min by shuttle',
        'Take the waterfront line to the restored tidal marsh and the promenade along the bay.',
        [
          [371, 251],
          [414, 235],
          [449, 235],
        ],
        'top'
      ),
      place(
        'Academy Gardens',
        396,
        312,
        'flower-lotus',
        '8 min on foot',
        'This quiet courtyard garden wraps around the teaching pavilions on the western slope.',
        [[374, 313]],
        'top'
      ),
      place(
        'Palace of Fine Arts',
        637,
        247,
        'columns',
        '11 min by shuttle',
        'The colonnade beside the lagoon has outlived several generations of Federation architects.',
        [
          [366, 254],
          [413, 234],
          [577, 257],
          [596, 228],
          [618, 222],
        ],
        'top'
      ),
      place(
        'Pacific Lookout',
        87,
        111,
        'binoculars',
        '14 min by shuttle',
        'The coast line ends just above the beach. On a clear day you can see the Farallon Islands.',
        [
          [347, 263],
          [344, 219],
          [228, 195],
          [195, 160],
          [179, 116],
          [133, 94],
        ],
        'top'
      ),
      place(
        'Diplomatic Archives',
        297,
        382,
        'books',
        '6 min on foot',
        'A short path from the suite leads to the garden reading room below the archives.',
        [
          [327, 347],
          [304, 363],
        ],
        'top'
      ),
      local(
        'North Pavilion',
        386,
        253,
        'columns',
        'San Francisco',
        'Follow the garden path up to the reception terrace.',
        1.28,
        'top'
      ),
      local(
        'Lagoon Walk',
        537,
        211,
        'footprints',
        'San Francisco',
        'The path traces the edge of the restored tidal pools.',
        1.28,
        'top'
      ),
      local(
        'Cypress Loop',
        174,
        287,
        'tree-evergreen',
        'San Francisco',
        'The sheltered loop stays quiet even on summit days.',
        1.28,
        'top'
      ),
      local(
        'Garden Shuttle',
        336,
        265,
        'tram',
        'San Francisco',
        'The garden line runs to the southern gate.',
        1.28,
        'top'
      ),
      local(
        'Arrival Court',
        337,
        368,
        'suitcase',
        'San Francisco',
        'The guest desk overlooks the circular drive.',
        2.06,
        'top'
      ),
      local(
        'West Atrium',
        326,
        286,
        'plant',
        'San Francisco',
        'A pocket garden links the two guest wings.',
        2.06,
        'top'
      ),
      local(
        'Bay Terrace',
        415,
        272,
        'binoculars',
        'San Francisco',
        'Watch the ferries come through the Golden Gate.',
        2.06,
        'top'
      ),
      local(
        'Tea Pavilion',
        419,
        346,
        'coffee',
        'San Francisco',
        'Ask for the local tea, steeped with leaves from the garden.',
        2.06,
        'top'
      ),
      local(
        'Bridge Terrace',
        221,
        170,
        'bridge',
        'Golden Gate Overlook',
        'The north tower sometimes disappears in the fog.',
        1.96,
        'top'
      ),
      local(
        'Tidal Garden',
        498,
        194,
        'waves',
        'Crissy Field',
        'Seagrass beds have returned along this stretch of bay.',
        1.96,
        'top'
      ),
      local(
        'Pacific Grove',
        119,
        158,
        'tree-evergreen',
        'Academy Gardens',
        'Look through the trees toward the coast.',
        1.96,
        'top'
      ),
      local(
        'Rotunda',
        645,
        271,
        'columns',
        'Palace of Fine Arts',
        'The dome reflects in the old lagoon.',
        1.96,
        'top'
      ),
      local(
        'Baker Steps',
        74,
        271,
        'stairs',
        'Pacific Lookout',
        'The steps lead down toward the beach.',
        1.96,
        'top'
      ),
      local(
        'Reading Court',
        279,
        395,
        'books',
        'Diplomatic Archives',
        'The courtyard has shaded tables for visiting researchers.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['San Francisco Bay', 455, 103, 'water', 3],
      ['Presidio', 205, 334, 'area', -5],
      ['Marina District', 701, 351, 'area', -9, 1.28],
      ['Golden Gate Bridge', 266, 70, 'minor', -76, 1.15],
      ['Crissy Marsh', 538, 226, 'water', 0, 1.65],
      ['Baker Beach', 60, 307, 'minor', -73, 1.3],
      ['Academy Green', 458, 336, 'minor', -4, 1.7],
    ],
  },
  {
    id: 'titanic',
    cover: '/images/neighborhoods/titanic-stay.webp',
    title: 'First-Class Suite',
    location: 'B Deck, RMS Titanic, North Atlantic',
    year: 'April 1912',
    home: [394, 245],
    transport: 'person-simple-walk',
    layer: 'Deck walks',
    color: '#684323',
    trail: '#98511c',
    meters: 0.035,
    intro:
      'Turn left for afternoon tea or right for the Grand Staircase. After dinner, the lower promenade is the quietest spot to watch the sea.',
    points: [
      place(
        'Grand Staircase',
        670,
        254,
        'stairs',
        '1 min walk',
        'The oak rail sweeps down toward the landing. Meet your steward by the flowers.',
        [
          [391, 302],
          [411, 333],
          [579, 333],
          [579, 257],
        ],
        'top'
      ),
      place(
        'Café Parisien',
        193,
        253,
        'coffee',
        '1 min walk',
        'The tables by the windows fill up at teatime.',
        [
          [345, 252],
          [318, 244],
          [277, 232],
          [277, 330],
          [201, 330],
          [201, 302],
        ],
        'top'
      ),
      place(
        'Reading Room',
        69,
        158,
        'books',
        '1 min walk',
        'Newspapers from Southampton are laid out beside the fireplace.',
        [
          [384, 303],
          [400, 331],
          [276, 330],
          [276, 168],
          [132, 168],
        ],
        'top'
      ),
      place(
        'Port Promenade',
        305,
        69,
        'waves',
        '1 min walk',
        'A sheltered stretch for a walk before breakfast.',
        [
          [386, 305],
          [398, 334],
          [275, 332],
          [275, 169],
          [231, 166],
          [231, 72],
        ],
        'top'
      ),
      place(
        'Starboard Promenade',
        473,
        428,
        'binoculars',
        '1 min walk',
        'Look over the rail for the little white crests on the water.',
        [
          [386, 305],
          [399, 331],
          [463, 329],
          [462, 423],
        ],
        'top'
      ),
      place(
        'Music Salon',
        77,
        321,
        'piano-keys',
        '1 min walk',
        'The piano sits at the far end of the room, just beyond the last tea table.',
        [
          [383, 308],
          [400, 331],
          [264, 332],
          [128, 332],
        ],
        'top'
      ),
      local(
        'Private Library',
        17,
        149,
        'books',
        'Titanic',
        'The upper shelves hold a collection of travel journals.',
        1.28,
        'top'
      ),
      local(
        'Writing Room',
        70,
        193,
        'pen',
        'Titanic',
        'The writing desk faces the passage.',
        1.28,
        'top'
      ),
      local(
        'Purser’s Desk',
        574,
        199,
        'suitcase',
        'Titanic',
        'Ask about dinner reservations here.',
        1.28,
        'top'
      ),
      local(
        'Suite B-56',
        521,
        128,
        'bed',
        'Titanic',
        'An outside cabin with two portholes.',
        1.28,
        'top'
      ),
      local(
        'Sitting Room',
        344,
        230,
        'armchair',
        'Titanic',
        'Tea is served at the round table.',
        1.28,
        'top'
      ),
      local(
        'Bedchamber',
        446,
        250,
        'bed',
        'Titanic',
        'The cabin steward turns down the bed at eight.',
        1.28,
        'top'
      ),
      local(
        'Private Bath',
        515,
        251,
        'bathtub',
        'Titanic',
        'The tub has separate saltwater and freshwater taps.',
        2.06,
        'top'
      ),
      local(
        'Suite Entrance',
        408,
        313,
        'door',
        'Titanic',
        'Find your brass key at the front desk.',
        2.06,
        'top'
      ),
      local(
        'Clock Landing',
        627,
        271,
        'clock',
        'Grand Staircase',
        'Passengers meet here before dinner.',
        1.96,
        'top'
      ),
      local(
        'Window Table',
        169,
        227,
        'coffee',
        'Café Parisien',
        'Ask the steward for the table by the glass.',
        1.96,
        'top'
      ),
      local(
        'Writing Desk',
        60,
        181,
        'pen',
        'Reading Room',
        'Ship stationery is kept in the drawer.',
        1.96,
        'top'
      ),
      local(
        'Deck Chairs',
        324,
        82,
        'chair',
        'Port Promenade',
        'Blankets are available from the steward.',
        1.96,
        'top'
      ),
      local(
        'Boat Deck Steps',
        578,
        62,
        'stairs',
        'Starboard Promenade',
        'The stair rises one level.',
        1.96,
        'top'
      ),
      local(
        'Piano',
        78,
        309,
        'piano-keys',
        'Music Salon',
        'The pianist takes requests after dinner.',
        1.96,
        'top'
      ),
      local(
        'Steward’s Pantry',
        253,
        367,
        'fork-knife',
        'Titanic',
        'The steward collects breakfast requests here.',
        1.28,
        'top'
      ),
      local(
        'Afternoon Tea',
        213,
        279,
        'coffee',
        'Titanic',
        'Tea is brought to your suite on a silver tray.',
        1.28,
        'top'
      ),
    ],
    labels: [
      ['North Atlantic', 400, 23, 'water', 0],
      ['Port Side', 516, 72, 'area', 0],
      ['Starboard Side', 221, 433, 'area', 0],
      ['B Deck', 365, 167, 'area', 0, 1.32],
      ['Suite Corridor', 425, 333, 'road', 0, 1.7],
      ['Verandah', 307, 152, 'minor', 0, 2],
      ['First Class', 421, 377, 'area', 0, 1.55],
    ],
  },
  {
    id: 'atlantis',
    cover: '/images/atlantis/home.webp',
    title: 'Crystal Villa',
    location: 'Inner Harbor, Atlantis',
    year: 'c. 9600 BCE',
    home: [373, 189],
    transport: 'sailboat',
    layer: 'Canal routes',
    color: '#105e68',
    trail: '#046673',
    meters: 1.25,
    intro:
      'Cross the marble bridges on foot or take a skiff between the rings. Morning boats bring fruit and flowers in through the west harbor.',
    points: [
      place(
        'Temple of the Tides',
        177,
        239,
        'columns',
        '5 min walk',
        'Cross the west bridge and follow the steps between the two cypresses.',
        [
          [375, 239],
          [269, 242],
          [230, 242],
        ],
        'top'
      ),
      place(
        'East Rotunda',
        561,
        233,
        'flower-lotus',
        '6 min walk',
        'The open colonnade has a clear view of boats coming through the east gate.',
        [
          [375, 239],
          [477, 242],
          [526, 242],
        ],
        'top'
      ),
      place(
        'Harbor Gardens',
        375,
        424,
        'flower',
        '4 min walk',
        'The garden circle sits right between the bridges. The roses open early here.',
        [
          [375, 246],
          [377, 337],
          [376, 383],
        ],
        'right'
      ),
      place(
        'West Landing',
        58,
        210,
        'anchor',
        '9 min by skiff',
        'The market boats pull in under the harbor arch before sunrise.',
        [
          [349, 151],
          [312, 149],
          [267, 187],
          [253, 242],
          [103, 232],
        ],
        'top'
      ),
      place(
        'East Harbor',
        701,
        250,
        'sailboat',
        '10 min by skiff',
        'A little fleet of sailing boats ties up beside the breakwater.',
        [
          [406, 146],
          [462, 177],
          [493, 241],
          [645, 236],
        ],
        'top'
      ),
      place(
        'North Arcade',
        376,
        101,
        'columns',
        '4 min walk',
        'Sheltered stalls line the curved path above the inner canal.',
        [
          [376, 147],
          [376, 113],
        ],
        'top'
      ),
      local(
        'West Fountain',
        211,
        275,
        'drop',
        'Atlantis',
        'A low marble rim circles the spring.',
        1.28,
        'top'
      ),
      local(
        'Upper Orchard',
        308,
        194,
        'tree',
        'Atlantis',
        'The trees here bear golden fruit.',
        1.28,
        'top'
      ),
      local(
        'North Landing',
        377,
        142,
        'anchor',
        'Atlantis',
        'Boats from the northern arcade tie up here.',
        1.28,
        'top'
      ),
      local(
        'Canal Stairs',
        469,
        243,
        'stairs',
        'Atlantis',
        'Take the white steps down to the water.',
        1.28,
        'top'
      ),
      local(
        'Crystal Pool',
        442,
        273,
        'waves',
        'Atlantis',
        'The crystal lining catches the morning light.',
        1.28,
        'top'
      ),
      local(
        'Citrus Court',
        409,
        216,
        'orange-slice',
        'Atlantis',
        'Breakfast is served beneath the trees.',
        2.06,
        'top'
      ),
      local(
        'Violet Loggia',
        353,
        225,
        'flower',
        'Atlantis',
        'The loggia looks east across the inner canal.',
        2.06,
        'top'
      ),
      local(
        'South Path',
        374,
        308,
        'footprints',
        'Atlantis',
        'A path leads between the garden walls.',
        2.06,
        'top'
      ),
      local(
        'West Portico',
        306,
        243,
        'columns',
        'Temple of the Tides',
        'A colonnade faces the landing.',
        1.96,
        'top'
      ),
      local(
        'Moon Steps',
        549,
        269,
        'stairs',
        'East Rotunda',
        'The pier is cool after sunset.',
        1.96,
        'top'
      ),
      local(
        'Rose Court',
        551,
        189,
        'flower',
        'Harbor Gardens',
        'Seek out the last pink blooms.',
        1.96,
        'top'
      ),
      local(
        'Beacon Tower',
        669,
        222,
        'lighthouse',
        'West Landing',
        'A small beacon marks the way home.',
        1.96,
        'top'
      ),
      local(
        'East Pier',
        721,
        292,
        'boat',
        'East Harbor',
        'Water taxis turn at this jetty.',
        1.96,
        'top'
      ),
      local(
        'Temple Court',
        176,
        282,
        'columns',
        'North Arcade',
        'A line of cypress trees divides the court.',
        1.96,
        'top'
      ),
      local(
        'North Bridge',
        378,
        120,
        'bridge',
        'Atlantis',
        'A single arch links the arcade to the gardens.',
        1.28,
        'top'
      ),
      local(
        'Colonnade',
        399,
        303,
        'columns',
        'Atlantis',
        'An open gallery looks out over the pool.',
        2.06,
        'top'
      ),
      local(
        'Fig Garden',
        326,
        290,
        'tree',
        'Atlantis',
        'The first fruit ripens in the little walled garden.',
        2.06,
        'top'
      ),
    ],
    labels: [
      ['Inner Harbor', 340, 351, 'water', 15],
      ['Outer Ring', 221, 56, 'water', -28],
      ['Garden Quarter', 495, 384, 'area', -41],
      ['West Quay', 52, 274, 'minor', -79, 1.42],
      ['Marble Bridge', 492, 232, 'road', 0, 1.9],
      ['Temple District', 198, 164, 'area', -28, 1.3],
      ['Canal Walk', 440, 333, 'minor', -34, 1.9],
      ['Villa Court', 379, 257, 'minor', 0, 2],
    ],
  },
  {
    id: 'bermuda',
    cover: '/images/bermuda-platform/home.webp',
    title: 'Research Platform',
    location: 'Bermuda Triangle, North Atlantic',
    year: '1953 CE (?)',
    home: [373, 245],
    transport: 'boat',
    layer: 'Launch routes',
    color: '#074e70',
    trail: '#073e74',
    meters: 0.55,
    intro:
      'The crew takes the launch to the reef at first light. On the return trip, compare your watch with the clock in the radio room.',
    points: [
      place(
        'West Reef',
        122,
        143,
        'fish',
        '4 min by boat',
        'The biologists take their morning count where the coral meets deeper water.',
        [
          [349, 292],
          [282, 263],
          [223, 217],
        ],
        'top'
      ),
      place(
        'Sounding Station',
        271,
        173,
        'waves',
        '2 min by boat',
        'Listen for the echo from the slope of the canyon.',
        [[320, 207]],
        'top'
      ),
      place(
        'South Shoal',
        472,
        429,
        'flask',
        '4 min by boat',
        'The launch stops here to fill a rack of seawater samples.',
        [
          [422, 298],
          [447, 382],
        ],
        'top'
      ),
      place(
        'Buoy Seven',
        551,
        240,
        'lifebuoy',
        '3 min by boat',
        'The logbook says this buoy drifts a few feet east each Thursday.',
        [
          [434, 267],
          [478, 259],
        ],
        'top'
      ),
      place(
        'Coral Bank',
        260,
        323,
        'fish-simple',
        '2 min by boat',
        'A shallow ridge arcs along the southern edge of the survey area.',
        [[336, 297]],
        'top'
      ),
      place(
        'North Shoal',
        371,
        67,
        'binoculars',
        '4 min by boat',
        'Watch the whitecaps break over the reef from the bow of the boat.',
        [
          [417, 175],
          [401, 118],
        ],
        'top'
      ),
      local(
        'Survey Launch',
        458,
        263,
        'boat',
        'Bermuda',
        'Two canvas seats face the deck.',
        1.28,
        'top'
      ),
      local(
        'Sample Buoy',
        349,
        346,
        'flask',
        'Bermuda',
        'The team records surface temperatures every hour.',
        1.28,
        'top'
      ),
      local(
        'Drift Line',
        496,
        139,
        'waves',
        'Bermuda',
        'The current bends east by the submerged reef.',
        1.28,
        'top'
      ),
      local(
        'North Transect',
        386,
        102,
        'compass',
        'Bermuda',
        'This is the first sampling line of the day.',
        1.28,
        'top'
      ),
      local(
        'Weather Dome',
        396,
        201,
        'cloud',
        'Bermuda',
        'The dome houses the instruments that record the squalls.',
        2.06,
        'top'
      ),
      local(
        'Launch Jetty',
        438,
        253,
        'anchor',
        'Bermuda',
        'Tie up beside the orange cleat.',
        1.28,
        'top'
      ),
      local(
        'Tide Gauge',
        322,
        274,
        'ruler',
        'Bermuda',
        'The dark stripe marks last night’s high tide.',
        2.06,
        'top'
      ),
      local(
        'Radio Float',
        303,
        229,
        'radio',
        'Bermuda',
        'The receiver still picks up yesterday’s weather report.',
        2.06,
        'top'
      ),
      local(
        'Coral Head',
        174,
        215,
        'fish',
        'West Reef',
        'Small fish move along the outer ledge.',
        1.96,
        'top'
      ),
      local(
        'Canyon Lip',
        565,
        309,
        'waves',
        'Sounding Station',
        'The seabed drops steeply to the east.',
        1.96,
        'top'
      ),
      local(
        'Shallow Bank',
        420,
        95,
        'fish',
        'South Shoal',
        'The water here is the color of glass.',
        1.96,
        'top'
      ),
      local(
        'East Eddy',
        619,
        180,
        'wind',
        'Buoy Seven',
        'Watch the white foam turn a slow circle.',
        1.96,
        'top'
      ),
      local(
        'Reef Edge',
        302,
        373,
        'fish',
        'Coral Bank',
        'The coral ends in a narrow finger.',
        1.96,
        'top'
      ),
      local(
        'North Buoy',
        285,
        72,
        'lifebuoy',
        'North Shoal',
        'The bell chimes every time a wave passes.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['North Atlantic', 618, 333, 'water', -20],
      ['The Cut', 232, 218, 'water', 52, 1.33],
      ['Back Reef', 109, 331, 'minor', -17],
      ['Deep Water', 558, 112, 'minor', 7, 1.3],
      ['Sand Waves', 160, 409, 'water', 17, 1.6],
      ['East Channel', 482, 212, 'water', 73, 1.5],
      ['Research Platform', 372, 301, 'area', 0, 1.9],
    ],
  },
  {
    id: 'persia',
    cover: '/images/alexander-camp/home.webp',
    title: 'Alexander’s Campaign Tent',
    location: 'Zagros Foothills, Persia',
    year: '330 BCE',
    home: [373, 236],
    transport: 'person-simple-walk',
    layer: 'Camp trails',
    color: '#67401f',
    trail: '#953b23',
    meters: 1.9,
    intro:
      'The camp sits on a low rise above the stream. Follow the footpath down to the ford or climb past the sheep to the spring.',
    points: [
      place(
        'Stone Ford',
        238,
        308,
        'waves',
        '7 min walk',
        'Flat stones lead across the stream to a patchwork of orchard terraces.',
        [
          [335, 242],
          [283, 268],
          [256, 292],
        ],
        'top'
      ),
      place(
        'Upper Pasture',
        316,
        128,
        'horse',
        '14 min walk',
        'The horses graze along the path below the ridge.',
        [
          [370, 186],
          [342, 167],
        ],
        'top'
      ),
      place(
        'East Crossing',
        472,
        353,
        'footprints',
        '6 min walk',
        'The short way to the meadow on the opposite bank.',
        [
          [386, 295],
          [458, 308],
        ],
        'top'
      ),
      place(
        'Orchard Terraces',
        135,
        362,
        'plant',
        '11 min walk',
        'Dry stone walls keep the rows of fruit trees level.',
        [
          [307, 252],
          [257, 291],
          [218, 329],
          [192, 345],
        ],
        'top'
      ),
      place(
        'Rock Spring',
        489,
        109,
        'drop',
        '9 min walk',
        'Water pours from a cleft in the outcrop.',
        [
          [398, 185],
          [451, 140],
        ],
        'top'
      ),
      place(
        'Olive Grove',
        544,
        189,
        'tree',
        '5 min walk',
        'Rest in the patch of shade beyond the last tents.',
        [
          [449, 224],
          [480, 223],
        ],
        'top'
      ),
      local(
        'Horse Lines',
        412,
        222,
        'horse',
        'Persia',
        'The horses are led to water before sunrise.',
        1.28,
        'top'
      ),
      local(
        'Dyers’ Tents',
        295,
        235,
        'tent',
        'Persia',
        'Crimson rugs lie out to dry.',
        1.28,
        'top'
      ),
      local(
        'Bread Hearth',
        339,
        266,
        'bread',
        'Persia',
        'Flatbread bakes against warm stone.',
        1.28,
        'top'
      ),
      local(
        'Stream Path',
        404,
        304,
        'waves',
        'Persia',
        'Follow the shaded bank toward the ford.',
        1.28,
        'top'
      ),
      local(
        'Map Table',
        352,
        232,
        'map-trifold',
        'Persia',
        'A leather case holds a roll of parchment.',
        2.06,
        'top'
      ),
      local(
        'Water Jars',
        390,
        270,
        'drop',
        'Persia',
        'Clay keeps water cool through the afternoon.',
        2.06,
        'top'
      ),
      local(
        'Linen Tent',
        353,
        202,
        'tent',
        'Persia',
        'Clean cloth is kept under the awning.',
        2.06,
        'top'
      ),
      local(
        'Fire Circle',
        397,
        242,
        'campfire',
        'Persia',
        'Arrive just before supper.',
        2.06,
        'top'
      ),
      local(
        'Stepping Stones',
        253,
        293,
        'footprints',
        'Stone Ford',
        'Flat rocks span the narrowest channel.',
        1.96,
        'top'
      ),
      local(
        'Shepherd’s Path',
        325,
        147,
        'signpost',
        'Upper Pasture',
        'A narrow track crosses the high pasture.',
        1.96,
        'top'
      ),
      local(
        'River Willows',
        454,
        336,
        'tree',
        'East Crossing',
        'Listen to the river under the branches.',
        1.96,
        'top'
      ),
      local(
        'Fig Trees',
        131,
        343,
        'tree',
        'Orchard Terraces',
        'The trees grow on a stone terrace.',
        1.96,
        'top'
      ),
      local(
        'Lower Pool',
        500,
        369,
        'drop',
        'Rock Spring',
        'Moss rings the cool spring.',
        1.96,
        'top'
      ),
      local(
        'Picnic Rock',
        513,
        215,
        'mountains',
        'Olive Grove',
        'The rock stays cool beneath the trees.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Zagros Foothills', 406, 77, 'area', -6],
      ['River Flats', 344, 349, 'water', 11],
      ['Olive Terraces', 569, 262, 'minor', -7, 1.3],
      ['Royal Camp', 360, 173, 'area', -6, 1.65],
      ['Camp Path', 298, 284, 'road', 12, 1.45],
      ['Riverside Trail', 450, 299, 'road', 0, 1.7],
    ],
  },
  {
    id: 'agra',
    cover: '/images/neighborhoods/agra-stay.webp',
    title: 'Shah Jahan’s Marble Suite',
    location: 'Yamuna Riverfront, Agra',
    year: '1650 CE',
    home: [373, 230],
    transport: 'person-simple-walk',
    layer: 'Garden walks',
    color: '#704227',
    trail: '#904721',
    meters: 4.6,
    intro:
      'Walk through the gardens to the river stairs. From the boat, the white marble of the mausoleum catches the last light.',
    points: [
      place(
        'Agra Fort',
        156,
        222,
        'columns',
        '16 min walk',
        'Shaded arches surround the geometric gardens within the red sandstone walls.',
        [
          [339, 240],
          [287, 262],
          [252, 264],
          [221, 263],
          [166, 256],
        ],
        'top'
      ),
      place(
        'Taj Mahal',
        614,
        214,
        'columns',
        '14 min by boat',
        'Approach by boat for a view of the white marble dome and its four corner minarets.',
        [
          [400, 265],
          [463, 293],
          [516, 288],
          [531, 254],
          [551, 245],
          [607, 246],
        ],
        'top'
      ),
      place(
        'River Steps',
        400,
        271,
        'boat',
        '5 min walk',
        'The river stairs lead to the ferrymen’s boats.',
        [
          [388, 239],
          [399, 252],
        ],
        'top'
      ),
      place(
        'Marble Court',
        194,
        210,
        'flower',
        '12 min walk',
        'Look for carved flowers along the marble screens.',
        [
          [337, 249],
          [280, 262],
          [232, 263],
          [192, 243],
        ],
        'top'
      ),
      place(
        'South Garden',
        616,
        363,
        'tree',
        '19 min by boat',
        'An enclosed orchard lies south of the garden walls.',
        [
          [399, 265],
          [470, 298],
          [519, 292],
          [548, 313],
          [613, 312],
        ],
        'top'
      ),
      place(
        'Delhi Gate',
        97,
        199,
        'columns',
        '26 min walk',
        'The stone approach leads toward a pair of round towers.',
        [
          [328, 210],
          [269, 167],
          [182, 142],
          [132, 154],
        ],
        'top'
      ),
      local(
        'Cypress Walk',
        352,
        235,
        'tree-evergreen',
        'Agra',
        'Tall cypresses line the path.',
        1.28,
        'top'
      ),
      local(
        'Garden Pavilion',
        338,
        268,
        'columns',
        'Agra',
        'A white pavilion overlooks the trees.',
        1.28,
        'top'
      ),
      local('River Terrace', 399, 183, 'waves', 'Agra', 'Look across the river bend.', 1.28, 'top'),
      local(
        'Boat Landing',
        401,
        349,
        'boat',
        'Agra',
        'The ferryman waits by the garden wall.',
        1.28,
        'top'
      ),
      local(
        'Marble Pool',
        345,
        208,
        'drop',
        'Agra',
        'A narrow pool reflects the dome.',
        2.06,
        'top'
      ),
      local(
        'East Veranda',
        394,
        227,
        'armchair',
        'Agra',
        'A shaded gallery overlooks the water.',
        2.06,
        'top'
      ),
      local(
        'Lime Orchard',
        360,
        155,
        'tree',
        'Agra',
        'Green fruit perfumes the enclosed court.',
        2.06,
        'top'
      ),
      local(
        'Jasmine Gate',
        354,
        257,
        'flower',
        'Agra',
        'Evening flowers frame the gateway.',
        2.06,
        'top'
      ),
      local(
        'Anguri Bagh',
        211,
        230,
        'flower',
        'Agra Fort',
        'The garden lies within the sandstone walls.',
        1.96,
        'top'
      ),
      local(
        'Reflecting Channel',
        613,
        312,
        'drop',
        'Taj Mahal',
        'The channel reflects the central dome.',
        1.96,
        'top'
      ),
      local(
        'Ferry Mooring',
        519,
        293,
        'anchor',
        'River Steps',
        'Boats wait at the sheltered bend.',
        1.96,
        'top'
      ),
      local(
        'Carved Screens',
        182,
        242,
        'columns',
        'Marble Court',
        'Sunlight falls through marble latticework.',
        1.96,
        'top'
      ),
      local(
        'Fruit Terrace',
        631,
        398,
        'tree',
        'South Garden',
        'A wall shelters the orchard.',
        1.96,
        'top'
      ),
      local(
        'Fort Wall',
        128,
        173,
        'columns',
        'Delhi Gate',
        'The sandstone is warm in the afternoon.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Yamuna', 439, 217, 'water', 81],
      ['Agra', 208, 98, 'area', -8],
      ['Orchards', 662, 130, 'area', 1, 1.32],
      ['River Gardens', 341, 129, 'minor', 7, 1.5],
      ['Charbagh', 607, 336, 'minor', 0, 1.65],
      ['Fort Road', 300, 252, 'road', -8, 1.55],
      ['Riverside Walk', 392, 189, 'road', 84, 1.9],
    ],
  },
  {
    id: 'tokyo',
    cover: '/images/neighborhoods/tokyo-stay.webp',
    title: 'Neo-Showa Capsule Pod',
    location: 'Parallel Tokyo, Japan',
    year: '2087 CE',
    home: [305, 216],
    transport: 'person-simple-walk',
    layer: 'Walking routes',
    color: '#564476',
    trail: '#875192',
    meters: 2,
    intro:
      'The monorail curves around the capsule towers. Under the tracks, a covered arcade runs from the station to the late-night noodle shops.',
    points: [
      place(
        'Loop Line Station',
        520,
        204,
        'train',
        '6 min walk',
        'Glass lifts climb to the platform. The last carriage has a window facing the river.',
        [
          [352, 210],
          [370, 208],
          [465, 225],
        ],
        'top'
      ),
      place(
        'Canal Bridge',
        67,
        235,
        'bridge',
        '9 min walk',
        'The little red pedestrian bridge is a favorite place to watch the boats.',
        [
          [262, 211],
          [243, 269],
          [141, 234],
        ],
        'top'
      ),
      place(
        'Sakura Shrine',
        691,
        167,
        'flower',
        '12 min walk',
        'Follow the stone lanterns uphill through the cherry trees.',
        [
          [342, 215],
          [374, 161],
          [451, 172],
          [574, 201],
          [631, 218],
          [683, 224],
        ],
        'top'
      ),
      place(
        'Shōwa Arcade',
        185,
        348,
        'game-controller',
        '7 min walk',
        'Vintage games take round brass tokens at the end of the covered street.',
        [
          [263, 213],
          [241, 283],
          [225, 315],
          [211, 336],
        ],
        'top'
      ),
      place(
        'Paper Lantern Market',
        209,
        154,
        'storefront',
        '5 min walk',
        'The stalls sell printed postcards of a Tokyo that never was.',
        [
          [263, 211],
          [275, 165],
        ],
        'top'
      ),
      place(
        'South Tram Stop',
        506,
        408,
        'tram',
        '6 min walk',
        'The streetcar stops beneath the elevated line.',
        [
          [365, 214],
          [364, 392],
          [478, 410],
        ],
        'top'
      ),
      local(
        'Capsule Tower 01',
        292,
        197,
        'buildings',
        'Tokyo',
        'This older tower has a public roof garden.',
        1.28,
        'top'
      ),
      local(
        'Night Ramen',
        405,
        250,
        'bowl-steam',
        'Tokyo',
        'A narrow counter sits beside the window.',
        1.28,
        'top'
      ),
      local(
        'Record House',
        271,
        273,
        'vinyl-record',
        'Tokyo',
        'The upstairs racks hold original Showa pressings.',
        1.28,
        'top'
      ),
      local(
        'Lantern Alley',
        200,
        114,
        'lamp',
        'Tokyo',
        'Lanterns swing under the passing train.',
        1.28,
        'top'
      ),
      local(
        'Roof Garden',
        325,
        231,
        'plant',
        'Tokyo',
        'Look across the tiles from the roof.',
        2.06,
        'top'
      ),
      local(
        'Bathhouse',
        363,
        195,
        'bathtub',
        'Tokyo',
        'The morning session is the quietest.',
        2.06,
        'top'
      ),
      local(
        'Pocket Park',
        390,
        140,
        'tree',
        'Tokyo',
        'A tiny green space between the towers.',
        2.06,
        'top'
      ),
      local(
        'Kissaten',
        284,
        235,
        'coffee',
        'Tokyo',
        'Try the hand-dripped house coffee.',
        2.06,
        'top'
      ),
      local(
        'Platform 2',
        488,
        229,
        'train',
        'Loop Line Station',
        'The outer loop train leaves every six minutes.',
        1.96,
        'top'
      ),
      local(
        'Red Lantern Pier',
        76,
        259,
        'boat',
        'Canal Bridge',
        'The last ferry waits for the evening train.',
        1.96,
        'top'
      ),
      local(
        'Torii Gate',
        688,
        204,
        'signpost',
        'Sakura Shrine',
        'Follow the stone path through the gate.',
        1.96,
        'top'
      ),
      local(
        'Game Room',
        158,
        331,
        'game-controller',
        'Shōwa Arcade',
        'The tokens also work upstairs.',
        1.96,
        'top'
      ),
      local(
        'Paper Mill',
        240,
        163,
        'storefront',
        'Paper Lantern Market',
        'A narrow workshop behind the market.',
        1.96,
        'top'
      ),
      local(
        'South Crossing',
        525,
        371,
        'tram',
        'South Tram Stop',
        'The crossing sits under the rail curve.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Shōwa District', 316, 111, 'area', 5],
      ['Loop Line', 356, 305, 'road', -20],
      ['East Quarter', 607, 321, 'area', 10],
      ['Canal Walk', 53, 160, 'road', -82, 1.3],
      ['Cherry Avenue', 448, 82, 'road', 5, 1.5],
      ['Tramway', 530, 317, 'road', -81, 1.45],
      ['Capsule Court', 313, 257, 'minor', 3, 1.75],
    ],
  },
  {
    id: 'berlin',
    cover: '/images/berlin-safehouse/home.webp',
    title: 'Resistance Safehouse Loft',
    location: 'Mitte, Berlin, Germany',
    year: '1944',
    home: [391, 301],
    transport: 'person-simple-walk',
    layer: 'Walking routes',
    color: '#674639',
    trail: '#78402d',
    meters: 2,
    intro:
      'The loft looks over a cobbled courtyard behind a bookshop. Walk across the square to the bakery, or follow the river to Museum Island.',
    points: [
      place(
        'Linden Square',
        335,
        230,
        'tree',
        '2 min walk',
        'A row of linden trees shades the benches around the small square.',
        [
          [390, 260],
          [356, 251],
          [336, 248],
        ],
        'top'
      ),
      place(
        'Spree Bridge',
        299,
        85,
        'bridge',
        '6 min walk',
        'The bridge offers a view down the river toward the domes.',
        [
          [389, 347],
          [302, 355],
          [300, 247],
          [292, 133],
        ],
        'top'
      ),
      place(
        'Museum Island',
        369,
        90,
        'columns',
        '11 min walk',
        'From the south bank you can see the outline of the cathedral beyond the trees.',
        [
          [385, 252],
          [300, 248],
          [295, 115],
          [296, 65],
          [330, 61],
        ],
        'top'
      ),
      place(
        'Courtyard Bakery',
        242,
        209,
        'bread',
        '7 min walk',
        'Look for stacked wooden trays in the courtyard off the long street.',
        [
          [384, 252],
          [295, 241],
          [242, 242],
        ],
        'top'
      ),
      place(
        'Tram Square',
        498,
        249,
        'tram',
        '6 min walk',
        'A sheltered stop stands beneath the corner windows.',
        [
          [393, 254],
          [469, 247],
        ],
        'top'
      ),
      place(
        'Railway Arches',
        438,
        467,
        'train',
        '7 min walk',
        'An elevated line passes over a row of small shops.',
        [
          [391, 350],
          [474, 350],
          [466, 459],
        ],
        'top'
      ),
      local(
        'Bookbindery',
        332,
        292,
        'books',
        'Berlin',
        'The courtyard workshop repairs old travel guides.',
        1.28,
        'top'
      ),
      local(
        'Print Shop',
        354,
        336,
        'newspaper',
        'Berlin',
        'The front window displays alphabet samples.',
        1.28,
        'top'
      ),
      local(
        'Corner Grocery',
        413,
        256,
        'basket',
        'Berlin',
        'The shop stands at the southern end of the square.',
        1.28,
        'top'
      ),
      local(
        'Courtyard Garden',
        417,
        307,
        'tree',
        'Berlin',
        'Two chestnut trees shelter the courtyard.',
        1.28,
        'top'
      ),
      local(
        'Bookshop',
        366,
        270,
        'books',
        'Berlin',
        'A narrow staircase climbs from the shop to the loft.',
        2.06,
        'top'
      ),
      local(
        'Bicycle Shed',
        352,
        297,
        'bicycle',
        'Berlin',
        'The old bike leans against the wall.',
        2.06,
        'top'
      ),
      local(
        'Attic Stairs',
        399,
        324,
        'stairs',
        'Berlin',
        'The wooden stairs creak on the last landing.',
        2.06,
        'top'
      ),
      local(
        'Linden Corner',
        307,
        259,
        'storefront',
        'Berlin',
        'Look for the carved lintel above the shop.',
        2.06,
        'top'
      ),
      local(
        'Market Stalls',
        325,
        212,
        'basket',
        'Linden Square',
        'Apples appear here in the autumn.',
        1.96,
        'top'
      ),
      local(
        'River Quay',
        311,
        133,
        'anchor',
        'Spree Bridge',
        'A stone walkway follows the bank.',
        1.96,
        'top'
      ),
      local(
        'Cathedral',
        481,
        92,
        'columns',
        'Museum Island',
        'The domes rise above the island.',
        1.96,
        'top'
      ),
      local(
        'Bread Counter',
        222,
        167,
        'bread',
        'Courtyard Bakery',
        'The rye loaves sell out first.',
        1.96,
        'top'
      ),
      local(
        'Tram Shelter',
        515,
        242,
        'tram',
        'Tram Square',
        'A covered stop on the east side of the square.',
        1.96,
        'top'
      ),
      local(
        'Viaduct',
        472,
        457,
        'train',
        'Railway Arches',
        'The train bends around the southern blocks.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Spree', 199, 87, 'water', 13],
      ['Mitte', 570, 350, 'area', -9],
      ['Unter den Linden', 157, 242, 'road', 1, 1.25],
      ['Stadtbahn', 282, 449, 'minor', 13, 1.45],
      ['Lindenhof', 395, 213, 'minor', 0, 1.5],
      ['Courtyard Lane', 387, 344, 'road', -2, 1.7],
      ['Kupfergraben', 427, 142, 'water', 8, 1.65],
    ],
  },
  {
    id: 'area',
    title: 'Classified Barracks',
    location: 'Groom Lake, Nevada, United States',
    year: '1962 CE',
    home: [339, 265],
    transport: 'person-simple-walk',
    layer: 'Walking routes',
    color: '#72482c',
    trail: '#88512e',
    meters: 1.4,
    intro:
      'At the edge of the dry lake, the diner serves breakfast until noon. The observatory keeps its own hours, according to a clock that runs backwards.',
    points: [
      place(
        'Silver Saucer Diner',
        434,
        275,
        'coffee',
        '4 min walk',
        'The cook makes a very good pie and never asks which planet you came from.',
        [
          [340, 248],
          [404, 247],
          [409, 263],
        ],
        'top'
      ),
      place(
        'Hilltop Observatory',
        73,
        144,
        'telescope',
        '15 min walk',
        'On clear evenings a brass telescope is set up on the terrace.',
        [
          [340, 247],
          [199, 247],
          [172, 225],
          [125, 218],
          [94, 176],
          [89, 151],
        ],
        'top'
      ),
      place(
        'Water Tower',
        522,
        198,
        'drop',
        '6 min walk',
        'A white tower casts the longest shadow in the village.',
        [
          [339, 248],
          [467, 248],
          [524, 248],
        ],
        'top'
      ),
      place(
        'Lakeside Stop',
        588,
        284,
        'bus',
        '10 min walk',
        'The minibus leaves a trail of fine white dust across the plain.',
        [
          [339, 248],
          [480, 248],
          [551, 250],
          [573, 280],
        ],
        'top'
      ),
      place(
        'Recreation Hall',
        462,
        347,
        'film-reel',
        '5 min walk',
        'Thursday’s matinee is another film about visitors from space.',
        [
          [339, 287],
          [405, 287],
          [408, 329],
          [445, 329],
        ],
        'top'
      ),
      place(
        'South Cabins',
        308,
        379,
        'house',
        '4 min walk',
        'The porches here face the evening sun.',
        [
          [343, 287],
          [404, 285],
          [408, 331],
          [311, 331],
          [308, 364],
        ],
        'top'
      ),
      local(
        'Guest Lounge',
        423,
        216,
        'armchair',
        'Area 51',
        'A stack of old magazines stands next to the jukebox.',
        1.28,
        'top'
      ),
      local(
        'Ice Machine',
        398,
        291,
        'snowflake',
        'Area 51',
        'The machine only makes very round ice.',
        1.28,
        'top'
      ),
      local(
        'Desert Garden',
        350,
        342,
        'plant',
        'Area 51',
        'The host waters the cacti on Thursdays.',
        1.28,
        'top'
      ),
      local(
        'Guest Laundry',
        370,
        378,
        'coat-hanger',
        'Area 51',
        'The dryer takes nickels.',
        1.28,
        'top'
      ),
      local('Cabin Three', 278, 304, 'bed', 'Area 51', 'The windows face the desert.', 2.06, 'top'),
      local(
        'Post Box',
        315,
        290,
        'envelope',
        'Area 51',
        'Letters leave on the afternoon bus.',
        2.06,
        'top'
      ),
      local(
        'Cabin One',
        296,
        225,
        'house',
        'Area 51',
        'The first porch in a row of three.',
        2.06,
        'top'
      ),
      local(
        'Star Deck',
        387,
        226,
        'sparkle',
        'Area 51',
        'The host supplies an old foldout star chart.',
        2.06,
        'top'
      ),
      local(
        'Pie Counter',
        454,
        283,
        'coffee',
        'Silver Saucer Diner',
        'Ask for a slice of the cherry pie.',
        1.96,
        'top'
      ),
      local(
        'Stargazing Bench',
        94,
        150,
        'binoculars',
        'Hilltop Observatory',
        'The seat faces the open sky.',
        1.96,
        'top'
      ),
      local(
        'Picnic Tables',
        484,
        299,
        'fork-knife',
        'Water Tower',
        'The water tower casts a patch of shade.',
        1.96,
        'top'
      ),
      local(
        'Salt Flats',
        657,
        296,
        'sun',
        'Lakeside Stop',
        'Weathered shafts of salt catch the light.',
        1.96,
        'top'
      ),
      local(
        'Record Player',
        444,
        352,
        'vinyl-record',
        'Recreation Hall',
        'The same single has played since Tuesday.',
        1.96,
        'top'
      ),
      local(
        'Laundry Line',
        351,
        371,
        'coat-hanger',
        'South Cabins',
        'Shirts dry in minutes in the heat.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Groom Lake', 687, 245, 'area', -72],
      ['Nevada', 289, 127, 'area', -7],
      ['West Ridge', 103, 97, 'minor', -12, 1.4],
      ['Cabin Row', 286, 287, 'road', 0, 1.75],
      ['Lake Road', 509, 239, 'road', 0, 1.3],
      ['Guest Quarters', 271, 201, 'area', 0, 1.55],
      ['Desert Trail', 460, 415, 'minor', -53, 1.3],
    ],
  },
  {
    id: 'lascaux',
    title: 'Cave Dwelling',
    location: 'Vézère Valley, Lascaux',
    year: '15,000 BCE',
    home: [360, 221],
    transport: 'person-simple-walk',
    layer: 'Footpaths',
    color: '#524a20',
    trail: '#7f451c',
    meters: 1.5,
    intro:
      'The cave opens onto a clearing above the Vézère. Follow the tracks through the grass to a bend in the river where deer come to drink.',
    points: [
      place(
        'River Bend',
        336,
        449,
        'waves',
        '5 min walk',
        'Small white pebbles mark the high point of last spring’s flood.',
        [
          [405, 278],
          [388, 332],
          [332, 380],
          [290, 404],
        ],
        'top'
      ),
      place(
        'Birch Grove',
        131,
        234,
        'tree',
        '9 min walk',
        'The pale trees stand just above a sheltered inlet.',
        [
          [305, 249],
          [230, 286],
          [169, 270],
        ],
        'top'
      ),
      place(
        'Flint Ridge',
        494,
        144,
        'mountains',
        '9 min walk',
        'Bands of dark flint run through the exposed limestone.',
        [
          [431, 234],
          [500, 214],
          [533, 169],
        ],
        'top'
      ),
      place(
        'Reindeer Crossing',
        535,
        343,
        'footprints',
        '6 min walk',
        'The river spreads thin enough here to see hoofprints in the silt.',
        [
          [405, 254],
          [447, 279],
          [486, 328],
        ],
        'top'
      ),
      place(
        'Pine Hollow',
        283,
        300,
        'tree-evergreen',
        '6 min walk',
        'Pine needles soften the floor of the hollow.',
        [
          [371, 263],
          [330, 294],
        ],
        'top'
      ),
      place(
        'West Bank',
        125,
        366,
        'fish',
        '10 min walk',
        'Small fish gather in the reeds by the shallows.',
        [
          [407, 278],
          [358, 366],
          [285, 403],
          [232, 390],
        ],
        'top'
      ),
      local(
        'River Path',
        375,
        342,
        'footprints',
        'Lascaux',
        'The grass gives way to a gravel track.',
        1.28,
        'top'
      ),
      local(
        'Ochre Bank',
        236,
        221,
        'palette',
        'Lascaux',
        'A red seam appears beneath the limestone.',
        1.28,
        'top'
      ),
      local(
        'Birch Pool',
        94,
        328,
        'drop',
        'Lascaux',
        'A spring emerges from the rock.',
        1.28,
        'top'
      ),
      local(
        'High Shelf',
        380,
        179,
        'mountains',
        'Lascaux',
        'The ledge looks down over the clearing.',
        1.28,
        'top'
      ),
      local(
        'Outer Hearth',
        392,
        238,
        'campfire',
        'Lascaux',
        'The hearth is sheltered by the rock face.',
        2.06,
        'top'
      ),
      local(
        'Stone Bench',
        329,
        238,
        'mountains',
        'Lascaux',
        'A flat rock sits beside the entrance.',
        2.06,
        'top'
      ),
      local(
        'Hazel Stand',
        320,
        279,
        'plant',
        'Lascaux',
        'The nuts ripen at the end of summer.',
        2.06,
        'top'
      ),
      local(
        'Water Hollow',
        493,
        275,
        'drop',
        'Lascaux',
        'Rain gathers in the natural basin.',
        2.06,
        'top'
      ),
      local(
        'Gravel Bar',
        328,
        441,
        'waves',
        'River Bend',
        'Pale pebbles form a narrow spit.',
        1.96,
        'top'
      ),
      local(
        'Tree Line',
        161,
        245,
        'tree',
        'Birch Grove',
        'The grove thins toward the meadow.',
        1.96,
        'top'
      ),
      local(
        'Chalk Outcrop',
        516,
        128,
        'mountains',
        'Flint Ridge',
        'White rock emerges from the grass.',
        1.96,
        'top'
      ),
      local(
        'Animal Tracks',
        552,
        319,
        'footprints',
        'Reindeer Crossing',
        'The prints turn north at the stream.',
        1.96,
        'top'
      ),
      local(
        'Pine Stand',
        273,
        286,
        'tree-evergreen',
        'Pine Hollow',
        'The soft ground is carpeted with needles.',
        1.96,
        'top'
      ),
      local(
        'Fishing Pool',
        154,
        356,
        'fish',
        'West Bank',
        'The water deepens just beyond the bend.',
        1.96,
        'top'
      ),
    ],
    labels: [
      ['Vézère', 196, 384, 'water', 28],
      ['Limestone Ridge', 311, 191, 'minor', -18],
      ['Oak Forest', 238, 102, 'area', 13],
      ['South Meadow', 341, 353, 'area', -17, 1.26],
      ['Deer Trail', 407, 291, 'road', 67, 1.7],
      ['Cave Mouth', 344, 212, 'minor', -22, 1.85],
    ],
  },
];
