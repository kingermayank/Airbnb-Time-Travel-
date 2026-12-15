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
    home: [375, 250],
    transport: 'bird',
    layer: 'Ikran routes',
    color: '#24695a',
    trail: '#126151',
    meters: 3,
    intro:
      'Vine bridges connect the nearest peaks. For the higher islands, meet your ikran at the edge of the forest.',
    points: [
      place(
        'Ikran Rookery',
        587,
        203,
        'bird',
        '4 min by ikran',
        'The morning flights leave from the high ledge overlooking the gorge.',
        [
          [429, 199],
          [488, 179],
          [536, 181],
        ]
      ),
      place(
        'Spirit Grove',
        164,
        192,
        'flower-lotus',
        '6 min by ikran',
        'Look for the first woodsprites along the forest edge just before dusk.',
        [
          [317, 162],
          [241, 146],
        ]
      ),
      place(
        'Cloud Falls',
        525,
        366,
        'waves',
        '5 min by ikran',
        'From the lower ridge you can see water falling past three levels of forest.',
        [
          [426, 315],
          [478, 351],
        ],
        'right'
      ),
      place(
        'Canopy Bridge',
        271,
        316,
        'bridge',
        '8 min on foot',
        'Follow the white trail from the bungalow to the woven crossing. The lower span sways in the mist.',
        [
          [333, 265],
          [308, 277],
          [286, 299],
        ],
        'left'
      ),
      place(
        'East Landing',
        652,
        264,
        'compass',
        '7 min by ikran',
        'Arrivals from the eastern forest set down on the open grass above the cliffs.',
        [
          [475, 290],
          [545, 281],
          [598, 262],
        ],
        'left'
      ),
      place(
        'Sky Arch',
        375,
        81,
        'mountains',
        '9 min by ikran',
        'A high pass between the two northern islands. Look down through the mist for the river.',
        [
          [403, 180],
          [404, 119],
        ]
      ),
      local(
        'Treetop Lookout',
        299,
        208,
        'binoculars',
        'Pandora',
        'A break in the canopy opens toward the River of Souls.',
        1.28
      ),
      local(
        'Rain Pool',
        437,
        268,
        'drop',
        'Pandora',
        'Spring water collects in a shallow basin near the edge of the island.',
        1.28
      ),
      local(
        'Vine Landing',
        320,
        292,
        'signpost',
        'Pandora',
        'The crossing begins under a low arch of woven roots.',
        1.28
      ),
      local(
        'East Span',
        500,
        260,
        'bridge',
        'Pandora',
        'Look down through the planks to see the cloud forest.',
        1.28
      ),
      local(
        'Orchid Hollow',
        415,
        189,
        'flower',
        'Pandora',
        'Look for clusters of pale flowers beneath the old canopy.',
        1.28
      ),
      local(
        'Bungalow Steps',
        351,
        252,
        'stairs',
        'Pandora',
        'Follow the steps cut into the roots up to your porch.',
        2.06
      ),
      local(
        'Hammock Grove',
        387,
        223,
        'tree',
        'Pandora',
        'The softest sleeping nets hang between the two broad trunks.',
        2.06
      ),
      local(
        'Moss Garden',
        397,
        280,
        'leaf',
        'Pandora',
        'Look for the first flicker of blue here at dusk.',
        2.06
      ),
      local(
        'Spring Crossing',
        338,
        281,
        'waves',
        'Pandora',
        'The little stream passes under a bridge made of roots.',
        2.06
      ),
      local(
        'Landing Ledge',
        621,
        219,
        'bird',
        'Ikran Rookery',
        'Keep the ledge clear for returning ikran.',
        1.96,
        'right'
      ),
      local(
        'Seed Tree',
        142,
        213,
        'plant',
        'Spirit Grove',
        'Woodsprites collect along the lower branches.',
        1.96,
        'left'
      ),
      local(
        'Mist Pool',
        499,
        384,
        'drop',
        'Cloud Falls',
        'The waterfall disappears into a pool of mist.',
        1.96,
        'left'
      ),
      local(
        'Trail Fork',
        300,
        304,
        'signpost',
        'Canopy Bridge',
        'The higher trail leads back to the bungalow.',
        1.96,
        'right'
      ),
      local(
        'Wind Shelf',
        682,
        248,
        'wind',
        'East Landing',
        'The updraft rises from the gorge.',
        1.96,
        'right'
      ),
      local(
        'North Perch',
        350,
        96,
        'bird',
        'Sky Arch',
        'A resting place above the clouds.',
        1.96,
        'left'
      ),
      local(
        'Wind Chimes',
        626,
        163,
        'wind',
        'Pandora',
        'The reeds sound a little different each time a wing brushes by.',
        1.28
      ),
      local(
        'Rookery Trail',
        557,
        235,
        'footprints',
        'Pandora',
        'Look for the woven rope at the start of the trail.',
        2.06
      ),
      local(
        'Cliff Garden',
        576,
        180,
        'flower',
        'Pandora',
        'Rock orchids grow in a long crack along the cliff.',
        2.06
      ),
      local(
        'Tether Post',
        642,
        187,
        'signpost',
        'Pandora',
        'A post on the high side of the rookery marks the meeting point.',
        2.06
      ),
    ],
    labels: [
      ['Hallelujah Mountains', 367, 149, 'area', -5],
      ['Cloud Forest', 119, 280, 'area', -15],
      ['Ayr Valley', 433, 351, 'area', 12],
      ['East Peak', 603, 140, 'area', -7],
      ['River of Souls', 231, 254, 'water', -28],
      ['Ikran Pass', 518, 235, 'minor', -15],
      ['The Lowlands', 586, 455, 'area', 4],
      ['North Ridge', 202, 67, 'area', -10],
      ['Sky Meadows', 390, 450, 'area'],
      ['Mist Hollow', 487, 151, 'minor', -8, 1.45],
      ['The Spires', 304, 203, 'minor', 12, 1.25],
      ['Banshee Point', 627, 314, 'minor', -5, 1.35],
      ['South Crossing', 147, 355, 'minor', -15, 1.35],
      ['Spring Trail', 357, 286, 'minor', 19, 1.7],
      ['West Span', 254, 189, 'road', 10],
      ['Eastern Crossing', 504, 251, 'road', -13],
      ['Vine Walk', 330, 234, 'road', 41, 1.38],
      ['Orchid Trail', 384, 196, 'road', -24, 1.56],
      ['Rain Pool Path', 418, 281, 'road', -9, 1.98],
      ['Meadow Loop', 390, 266, 'road', 54, 2.02],
    ],
  },
  {
    id: 'mars',
    cover: '/images/neighborhoods/mars-stay.webp',
    title: 'Mars Colony Pod',
    location: 'Olympus Mons, Mars',
    year: '2050 CE',
    home: [379, 241],
    transport: 'jeep',
    layer: 'Rover routes',
    color: '#95412b',
    trail: '#91362a',
    meters: 17,
    intro:
      'The colony sits between two old lava flows. Take the rover out to the rim or watch the dust roll in from the observation dome.',
    points: [
      place(
        'Observation Dome',
        146,
        156,
        'telescope',
        '12 min by rover',
        'The dome faces uphill toward the summit of Olympus Mons. Dusk is the best time to see the blue sunset.',
        [
          [327, 231],
          [274, 228],
          [242, 195],
          [183, 179],
        ]
      ),
      place(
        'Lava Tubes',
        550,
        327,
        'mountains',
        '9 min by rover',
        'A chain of collapsed lava tubes runs beneath the east rim. The overlook sits above the first opening.',
        [
          [392, 293],
          [437, 317],
          [511, 329],
        ]
      ),
      place(
        'Greenhouse 3',
        257,
        268,
        'plant',
        '6 min by rover',
        'The third greenhouse grows herbs for the colony kitchen beneath a clear pressure shell.',
        [
          [325, 232],
          [272, 229],
          [262, 245],
        ],
        'left'
      ),
      place(
        'Solar Field',
        515,
        155,
        'sun',
        '10 min by rover',
        'Rows of collectors track the sun across the flat northern shelf.',
        [
          [425, 213],
          [453, 189],
          [497, 174],
        ]
      ),
      place(
        'South Relay',
        160,
        361,
        'radio',
        '15 min by rover',
        'The old antenna is still the first stop on the science team’s morning loop.',
        [
          [273, 229],
          [246, 283],
          [209, 312],
          [185, 337],
        ],
        'right'
      ),
      place(
        'Rover Depot',
        612,
        431,
        'jeep',
        '18 min by rover',
        'The long-range rovers recharge on the south side of the basin.',
        [
          [390, 292],
          [436, 317],
          [524, 331],
          [559, 357],
          [578, 416],
        ],
        'top'
      ),
      local(
        'Habitat Two',
        325,
        225,
        'house',
        'Mars',
        'The first pressure tunnel connects this habitat with the main hub.',
        1.28
      ),
      local(
        'West Crossing',
        255,
        222,
        'signpost',
        'Mars',
        'Rover tracks divide toward the ridge and the greenhouse.',
        1.28
      ),
      local(
        'Science Annex',
        439,
        213,
        'flask',
        'Mars',
        'Recent samples are on display beside the lab window.',
        1.28
      ),
      local(
        'Basalt Hollow',
        422,
        308,
        'mountains',
        'Mars',
        'Look for the dark line where two ancient flows meet.',
        1.28
      ),
      local(
        'North Airlock',
        379,
        219,
        'door',
        'Mars',
        'A small gauge shows when the doors are ready.',
        2.06
      ),
      local(
        'Collector Grid',
        407,
        231,
        'sun',
        'Mars',
        'Dust brushes sweep the panels each morning.',
        2.06
      ),
      local(
        'South Airlock',
        379,
        268,
        'door',
        'Mars',
        'Morning excursions leave from the lower door.',
        2.06
      ),
      local(
        'Rover Court',
        349,
        242,
        'jeep',
        'Mars',
        'A covered walkway leads to the short-range rovers.',
        2.06
      ),
      local(
        'Telescope Terrace',
        171,
        176,
        'telescope',
        'Observation Dome',
        'The ridge keeps the lights of the settlement out of view.',
        1.96,
        'right'
      ),
      local(
        'Basalt Arch',
        517,
        313,
        'mountains',
        'Lava Tubes',
        'Look for a narrow gap in the wall of the ancient lava flow.',
        1.96,
        'left'
      ),
      local(
        'Herb Beds',
        288,
        281,
        'plant',
        'Greenhouse 3',
        'The kitchen saves the last few leaves of basil for supper.',
        1.96,
        'right'
      ),
      local(
        'Panel Row 7',
        491,
        177,
        'sun',
        'Solar Field',
        'One row still uses the first-generation mounts.',
        1.96,
        'left'
      ),
      local(
        'Radio Hut',
        189,
        345,
        'radio',
        'South Relay',
        'An old call sign is painted on the cabin door.',
        1.96,
        'right'
      ),
      local(
        'Charging Bay',
        582,
        420,
        'battery-charging',
        'Rover Depot',
        'Return the long-range rover here after a day in the basin.',
        1.96,
        'left'
      ),
    ],
    labels: [
      ['Olympus Mons', 327, 140, 'area', -13],
      ['Eastern Escarpment', 628, 220, 'area', 28],
      ['Lava Plains', 368, 342, 'area', 7],
      ['West Ridge', 112, 256, 'area', 22],
      ['North Rim', 486, 77, 'minor'],
      ['Caldera Road', 263, 193, 'minor', 27],
      ['Dust Basin', 451, 278, 'minor', 8],
      ['South Shelf', 463, 421, 'area', -8],
      ['Noctis Spur', 92, 78, 'minor'],
      ['Lava Channel', 660, 325, 'minor', 18, 1.3],
      ['Habitat Ring', 421, 240, 'minor', 0, 1.8],
      ['Dune Field', 299, 376, 'minor', -16, 1.3],
      ['Relay Road', 468, 188, 'road', -30],
      ['South Track', 216, 310, 'road', -42],
      ['Habitat Way', 351, 236, 'road', 9, 1.4],
      ['Collector Spur', 402, 217, 'road', -6, 1.86],
      ['Greenhouse Path', 334, 284, 'road', 3, 1.63],
      ['East Rim Track', 445, 260, 'road', -82, 1.93],
    ],
  },
  {
    id: 'moon',
    cover: '/images/lunar-hilton/home.webp',
    title: 'Lunar Hilton Penthouse',
    location: 'Sea of Tranquility, Moon',
    year: '2156 CE',
    home: [380, 253],
    transport: 'jeep',
    layer: 'Rover routes',
    color: '#505886',
    trail: '#514597',
    meters: 10,
    intro:
      'Follow the tracks from the hotel to Tranquility Base. The Apollo 11 gift shop still sells freeze-dried ice cream.',
    points: [
      place(
        'Tranquility Base',
        218,
        206,
        'flag',
        '7 min by rover',
        'See the Apollo 11 landing site from the viewing platform just beyond the original footprints.',
        [
          [343, 253],
          [301, 234],
          [271, 213],
          [239, 210],
        ]
      ),
      place(
        'Earthrise Lookout',
        568,
        330,
        'binoculars',
        '9 min by rover',
        'The crater rim frames the Earth above the plain. The hotel keeps a 2089 rover ready for the ride.',
        [
          [411, 287],
          [451, 298],
          [494, 307],
          [530, 334],
        ]
      ),
      place(
        'Apollo Gift Shop',
        248,
        329,
        'storefront',
        '6 min by rover',
        'The ice cream is still in foil pouches. The shop closes at eight, Moon Standard Time.',
        [
          [333, 278],
          [300, 301],
          [267, 317],
        ]
      ),
      place(
        'Lunar Shuttle',
        557,
        130,
        'rocket-launch',
        '11 min by rover',
        'The hotel shuttle meets incoming flights on the north pad, a short drive from the penthouse.',
        [
          [415, 244],
          [469, 229],
          [487, 206],
          [522, 174],
          [543, 170],
        ]
      ),
      place(
        'Solar Array',
        659,
        115,
        'sun',
        '14 min by rover',
        'These panels feed the reserve grid that keeps the hotel running through the lunar night.',
        [
          [461, 231],
          [521, 174],
          [583, 126],
        ]
      ),
      place(
        'Rim Station',
        129,
        131,
        'radio',
        '13 min by rover',
        'The research crew measures the temperature difference between the sun and shadow sides of the crater.',
        [
          [300, 235],
          [262, 212],
          [218, 206],
          [150, 164],
        ],
        'right'
      ),
      local(
        'Lunar Transit',
        422,
        236,
        'jeep',
        'Moon',
        'Meet the hotel rover at the edge of the landing court.',
        1.28
      ),
      local(
        'Hydroponic Garden',
        318,
        232,
        'plant',
        'Moon',
        'Young greens grow under lamps on the lower level.',
        1.28
      ),
      local(
        'Quiet Crater',
        427,
        309,
        'moon',
        'Moon',
        'The rim hides the hotel lights during the long night.',
        1.28
      ),
      local(
        'Sample Lab',
        342,
        311,
        'flask',
        'Moon',
        'Look through the glass at the trays of lunar basalt.',
        1.28
      ),
      local(
        'Airlock B',
        403,
        256,
        'door',
        'Moon',
        'Guests leave pressure suits on the outer side of this door.',
        2.06
      ),
      local(
        'Orbit Café',
        368,
        226,
        'coffee',
        'Moon',
        'Order your coffee with a lid for the walk back.',
        2.06
      ),
      local(
        'Suit Room',
        352,
        264,
        'coat-hanger',
        'Moon',
        'The attendant fits gloves before each excursion.',
        2.06
      ),
      local(
        'Earth Lounge',
        388,
        284,
        'armchair',
        'Moon',
        'The blue Earth hangs above a silver horizon.',
        2.06
      ),
      local(
        'Viewing Deck',
        241,
        218,
        'binoculars',
        'Tranquility Base',
        'A low platform keeps visitors clear of the original prints.',
        1.96,
        'right'
      ),
      local(
        'Scope 02',
        598,
        317,
        'telescope',
        'Earthrise Lookout',
        'Turn the focus ring to see the clouds over Earth.',
        1.96,
        'right'
      ),
      local(
        'Post Office',
        223,
        342,
        'envelope',
        'Apollo Gift Shop',
        'Pick up a lunar postmark.',
        1.96,
        'left'
      ),
      local(
        'Arrivals',
        532,
        147,
        'suitcase',
        'Lunar Shuttle',
        'Crew members meet every incoming flight.',
        1.96,
        'left'
      ),
      local(
        'Power House',
        625,
        106,
        'sun',
        'Solar Array',
        'The batteries here carry the hotel through the night.',
        1.96,
        'left'
      ),
      local(
        'Survey Mast',
        153,
        146,
        'radio',
        'Rim Station',
        'The instruments record changes in the regolith.',
        1.96,
        'right'
      ),
    ],
    labels: [
      ['Mare Tranquillitatis', 342, 145, 'area', -9],
      ['Little West Crater', 143, 266, 'minor', -9],
      ['East Ridge', 632, 219, 'area', -13],
      ['Tranquility Plain', 396, 361, 'area', 5],
      ['Survey Road', 493, 209, 'minor', -20],
      ['Crater Trail', 513, 315, 'minor', 19, 1.45],
      ['West Rim', 80, 228, 'area', -56, 1.5],
      ['South Crater', 652, 402, 'area', -20],
      ['Shuttle Approach', 435, 65, 'minor', -6],
      ['Landing Flats', 201, 398, 'minor', -8],
      ['Habitat 01', 425, 250, 'minor', 0, 1.8],
      ['Base Road', 268, 216, 'road', 18],
      ['Sea of Tranquility', 170, 40, 'minor', 7, 1.65],
      ['East Traverse', 470, 302, 'road', 11, 1.39],
      ['Transit Loop', 373, 213, 'road', 1, 1.94],
      ['Shuttle Road', 439, 244, 'road', -15, 1.75],
      ['West Traverse', 315, 289, 'road', -31, 1.65],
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
        ]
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
        'left'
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
        ]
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
        'right'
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
        1.28
      ),
      local(
        'White Horse Tavern',
        328,
        168,
        'pint-glass',
        'New York',
        'The Hudson Street tavern has been serving the Village since 1880.',
        1.28
      ),
      local(
        'Jefferson Market',
        474,
        180,
        'books',
        'New York',
        'The former courthouse now holds a branch of the public library.',
        1.28
      ),
      local(
        'The Village Vanguard',
        417,
        137,
        'music-notes',
        'New York',
        'Down the stairs on Seventh Avenue South, the first set starts after dark.',
        1.28
      ),
      local(
        'Film Forum',
        444,
        369,
        'film-reel',
        'New York',
        'Look for the paper listings outside the West Houston Street cinema.',
        1.28
      ),
      local(
        'Chumley’s',
        371,
        237,
        'pint-glass',
        'New York',
        'The unmarked Bedford Street entrance is easy to miss.',
        2.06
      ),
      local(
        'Grove Court',
        352,
        266,
        'park',
        'New York',
        'Look through the iron gate at a row of brick houses.',
        2.06
      ),
      local(
        'One If by Land',
        399,
        282,
        'fork-knife',
        'New York',
        'A tucked-away carriage house on Barrow Street.',
        2.06
      ),
      local(
        'Record Shop',
        414,
        231,
        'vinyl-record',
        'New York',
        'Flip through the bins for a New York souvenir.',
        2.06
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
    home: [379, 242],
    transport: 'sailboat',
    layer: 'Local routes',
    color: '#79512b',
    trail: '#8a4d20',
    meters: 5,
    intro:
      'A narrow canal links the villa to Khufu’s harbor. At sunrise, crews unload stone at the foot of the causeway.',
    points: [
      place(
        'Khufu’s Pyramid',
        152,
        228,
        'pyramid',
        '21 min on foot',
        'Walk west past the harbor to the edge of the plateau. The Great Pyramid is still rising, course by course.',
        [
          [355, 233],
          [313, 236],
          [290, 255],
          [239, 247],
          [190, 242],
        ]
      ),
      place(
        'River Landing',
        493,
        213,
        'sailboat',
        '9 min on foot',
        'The boatmen tie up along the sheltered bank, where the village path meets the Nile.',
        [
          [419, 233],
          [449, 224],
          [468, 219],
        ]
      ),
      place(
        'Date Grove',
        309,
        354,
        'tree-palm',
        '11 min on foot',
        'The path south threads between irrigation ditches and shady stands of date palms.',
        [
          [362, 285],
          [333, 311],
          [308, 323],
        ],
        'left'
      ),
      place(
        'Stone Harbor',
        285,
        260,
        'anchor',
        '12 min by boat',
        'Ride the canal west toward the unloading basin to watch the stone barges come in.',
        [
          [358, 253],
          [338, 252],
          [320, 267],
          [290, 269],
        ]
      ),
      place(
        'Reed Island',
        549,
        311,
        'plant',
        '18 min by boat',
        'Ask a local boatman to take you through the quiet channel beside the island.',
        [
          [416, 258],
          [455, 231],
          [501, 227],
          [523, 252],
          [521, 295],
        ],
        'right'
      ),
      place(
        'Bakers’ Village',
        402,
        428,
        'bread',
        '15 min on foot',
        'Follow the floodplain path to the courtyard ovens for warm emmer bread.',
        [
          [357, 309],
          [304, 328],
          [310, 367],
          [364, 384],
        ],
        'right'
      ),
      local(
        'Canal Steps',
        342,
        253,
        'stairs',
        'Giza',
        'Water jars stand in the shade at the lower landing.',
        1.28
      ),
      local(
        'Flax Fields',
        419,
        183,
        'plant',
        'Giza',
        'Watch the stems turn gold before harvest.',
        1.28
      ),
      local(
        'Papyrus Bank',
        473,
        280,
        'leaf',
        'Giza',
        'The reeds make a sheltered edge along the Nile.',
        1.28
      ),
      local(
        'Potters’ Court',
        316,
        173,
        'fire',
        'Giza',
        'Clay pots dry in long rows beside the ovens.',
        1.28
      ),
      local(
        'Palm Court',
        361,
        223,
        'tree-palm',
        'Giza',
        'Shade from the tallest date palms reaches the porch after noon.',
        2.06
      ),
      local(
        'Bread Oven',
        397,
        251,
        'bread',
        'Giza',
        'The last batch of flat loaves is ready at midday.',
        2.06
      ),
      local(
        'Linen Store',
        389,
        211,
        'basket',
        'Giza',
        'Fresh linen is folded into shallow reed baskets.',
        2.06
      ),
      local(
        'Garden Pool',
        369,
        272,
        'drop',
        'Giza',
        'A little channel replenishes the garden after the flood.',
        2.06
      ),
      local(
        'East Terrace',
        180,
        239,
        'columns',
        'Khufu’s Pyramid',
        'The terraces look down the causeway toward the floodplain.',
        1.96,
        'right'
      ),
      local(
        'Mooring Steps',
        474,
        228,
        'sailboat',
        'River Landing',
        'The shallow steps disappear at high water.',
        1.96,
        'left'
      ),
      local(
        'Harvest Court',
        328,
        335,
        'basket',
        'Date Grove',
        'Fresh dates are laid on woven palm mats.',
        1.96,
        'right'
      ),
      local(
        'Boat Basin',
        260,
        267,
        'anchor',
        'Stone Harbor',
        'Stone barges turn in the basin before unloading.',
        1.96,
        'left'
      ),
      local(
        'Heron Bank',
        565,
        329,
        'bird',
        'Reed Island',
        'Watch for white birds at the edge of the reeds.',
        1.96,
        'right'
      ),
      local(
        'Millstones',
        382,
        417,
        'bread',
        'Bakers’ Village',
        'Emmer is ground here every morning.',
        1.96,
        'left'
      ),
    ],
    labels: [
      ['Giza Plateau', 154, 152, 'area', -12],
      ['Floodplain', 367, 151, 'area', -5],
      ['Nile River', 565, 210, 'water', 77],
      ['East Bank', 648, 312, 'area', -12],
      ['Western Quarry', 108, 317, 'minor', -23],
      ['Royal Causeway', 228, 239, 'minor', 12, 1.5],
      ['Canal Gardens', 404, 296, 'minor', -10],
      ['North Fields', 327, 64, 'area', 3],
      ['Irrigation Channel', 630, 157, 'minor', -5, 1.2],
      ['Upper Bank', 297, 446, 'minor', 6],
      ['Canal Path', 318, 254, 'road', -4],
      ['East Bank Road', 651, 233, 'road', -60, 1.28],
      ['Granary Road', 424, 230, 'road', -15, 1.55],
      ['Garden Walk', 383, 213, 'road', -30, 1.8],
      ['Field Track', 330, 195, 'road', 57, 1.48],
    ],
  },
  {
    id: 'bay',
    cover: '/images/federation-suite/home.webp',
    title: 'Federation Ambassador Suite',
    location: 'The Presidio, San Francisco, Earth',
    year: '2364 CE',
    home: [358, 290],
    transport: 'tram',
    layer: 'Shuttle lines',
    color: '#285b74',
    trail: '#286884',
    meters: 10,
    intro:
      'An electric shuttle links the diplomatic gardens with the waterfront. For the best bridge view, get off at the last stop along the bluffs.',
    points: [
      place(
        'Golden Gate Overlook',
        219,
        183,
        'bridge',
        '7 min by shuttle',
        'Look north over the old bridge from the bluff near Fort Point. The towers often break through the early fog.',
        [
          [338, 267],
          [297, 253],
          [254, 244],
          [232, 223],
        ]
      ),
      place(
        'Crissy Field',
        484,
        231,
        'waves',
        '5 min by shuttle',
        'Take the waterfront line to the restored tidal marsh and the promenade along the bay.',
        [
          [411, 261],
          [460, 263],
        ]
      ),
      place(
        'Academy Gardens',
        260,
        329,
        'flower-lotus',
        '8 min on foot',
        'This quiet courtyard garden wraps around the teaching pavilions on the western slope.',
        [
          [331, 321],
          [305, 337],
        ],
        'left'
      ),
      place(
        'Palace of Fine Arts',
        633,
        240,
        'columns',
        '11 min by shuttle',
        'The colonnade beside the lagoon has outlived several generations of Federation architects.',
        [
          [413, 261],
          [505, 264],
          [560, 264],
          [589, 250],
        ]
      ),
      place(
        'Pacific Lookout',
        108,
        322,
        'binoculars',
        '14 min by shuttle',
        'The coast line ends just above the beach. On a clear day you can see the Farallon Islands.',
        [
          [330, 329],
          [277, 345],
          [220, 341],
          [160, 314],
        ]
      ),
      place(
        'Diplomatic Archives',
        448,
        355,
        'books',
        '6 min on foot',
        'A short path from the suite leads to the garden reading room below the archives.',
        [
          [394, 319],
          [433, 331],
        ],
        'right'
      ),
      local(
        'North Pavilion',
        309,
        229,
        'columns',
        'San Francisco',
        'Follow the garden path up to the reception terrace.',
        1.28
      ),
      local(
        'Lagoon Walk',
        441,
        259,
        'footprints',
        'San Francisco',
        'The path traces the edge of the restored tidal pools.',
        1.28
      ),
      local(
        'Cypress Loop',
        274,
        287,
        'tree-evergreen',
        'San Francisco',
        'The sheltered loop stays quiet even on summit days.',
        1.28
      ),
      local(
        'Garden Shuttle',
        362,
        355,
        'tram',
        'San Francisco',
        'The garden line runs to the southern gate.',
        1.28
      ),
      local(
        'Arrival Court',
        347,
        262,
        'suitcase',
        'San Francisco',
        'The guest desk overlooks the circular drive.',
        2.06
      ),
      local(
        'West Atrium',
        326,
        303,
        'plant',
        'San Francisco',
        'A pocket garden links the two guest wings.',
        2.06
      ),
      local(
        'Bay Terrace',
        385,
        271,
        'binoculars',
        'San Francisco',
        'Watch the ferries come through the Golden Gate.',
        2.06
      ),
      local(
        'Tea Pavilion',
        381,
        319,
        'coffee',
        'San Francisco',
        'Ask for the local tea, steeped with leaves from the garden.',
        2.06
      ),
      local(
        'Bridge Terrace',
        234,
        163,
        'bridge',
        'Golden Gate Overlook',
        'The north tower sometimes disappears in the fog.',
        1.96,
        'right'
      ),
      local(
        'Tidal Garden',
        512,
        226,
        'waves',
        'Crissy Field',
        'Seagrass beds have returned along this stretch of bay.',
        1.96,
        'right'
      ),
      local(
        'Pacific Grove',
        232,
        339,
        'tree-evergreen',
        'Academy Gardens',
        'Look through the trees toward the coast.',
        1.96,
        'left'
      ),
      local(
        'Rotunda',
        648,
        226,
        'columns',
        'Palace of Fine Arts',
        'The dome reflects in the old lagoon.',
        1.96,
        'right'
      ),
      local(
        'Baker Steps',
        94,
        343,
        'stairs',
        'Pacific Lookout',
        'The steps lead down toward the beach.',
        1.96,
        'left'
      ),
      local(
        'Reading Court',
        479,
        365,
        'books',
        'Diplomatic Archives',
        'The courtyard has shaded tables for visiting researchers.',
        1.96,
        'right'
      ),
    ],
    labels: [
      ['San Francisco Bay', 485, 161, 'water', -4],
      ['Golden Gate', 161, 123, 'water', -6],
      ['Presidio', 223, 270, 'area', -8],
      ['Marina District', 658, 332, 'area', -15],
      ['Richmond District', 321, 422, 'area', -4],
      ['Pacific Heights', 578, 410, 'area', -12],
      ['Baker Beach', 86, 240, 'water', -55],
      ['Lyon Street', 569, 310, 'minor', -20],
      ['Parade Ground', 327, 220, 'minor', 16, 1.32],
      ['West Campus', 293, 291, 'minor', -20, 1.75],
      ['Presidio Parkway', 484, 258, 'road', 7],
      ['Lombard Street', 664, 269, 'road', 3, 1.44],
      ['Bay Trail', 340, 261, 'road', 46, 1.63],
      ['Loop Road', 334, 317, 'road', 43, 1.93],
      ['Campus Walk', 415, 326, 'road', 18, 1.84],
      ['Lake Trail', 273, 265, 'road', 14, 2.18],
    ],
  },
  {
    id: 'titanic',
    cover: '/images/neighborhoods/titanic-stay.webp',
    title: 'First-Class Suite',
    location: 'B Deck, RMS Titanic, North Atlantic',
    year: 'April 1912',
    home: [392, 249],
    transport: 'person-simple-walk',
    layer: 'Deck walks',
    color: '#684323',
    trail: '#98511c',
    meters: 0.13,
    intro:
      'Turn left for afternoon tea or right for the Grand Staircase. After dinner, the lower promenade is the quietest spot to watch the sea.',
    points: [
      place(
        'Grand Staircase',
        599,
        251,
        'stairs',
        '2 min walk',
        'The oak rail sweeps down toward the landing. Meet your steward by the flowers.',
        [
          [407, 205],
          [558, 205],
          [567, 229],
        ]
      ),
      place(
        'Café Parisien',
        104,
        223,
        'coffee',
        '3 min walk',
        'The tables by the windows fill up at teatime.',
        [
          [406, 205],
          [249, 205],
          [249, 252],
          [156, 252],
        ]
      ),
      place(
        'Reading Room',
        208,
        195,
        'books',
        '2 min walk',
        'Newspapers from Southampton are laid out beside the fireplace.',
        [
          [407, 205],
          [248, 205],
          [248, 247],
          [206, 247],
        ]
      ),
      place(
        'Port Promenade',
        323,
        122,
        'waves',
        '3 min walk',
        'A sheltered stretch for a walk before breakfast.',
        [
          [407, 205],
          [250, 205],
          [250, 122],
        ]
      ),
      place(
        'Starboard Promenade',
        489,
        385,
        'binoculars',
        '3 min walk',
        'Look over the rail for the little white crests on the water.',
        [
          [415, 301],
          [520, 301],
          [520, 385],
        ]
      ),
      place(
        'Music Salon',
        99,
        327,
        'piano-keys',
        '4 min walk',
        'The piano sits at the far end of the room, just beyond the last tea table.',
        [
          [415, 301],
          [157, 301],
          [157, 326],
        ]
      ),
      local(
        'Private Library',
        202,
        168,
        'books',
        'Titanic',
        'The upper shelves hold a collection of travel journals.',
        1.28
      ),
      local(
        'Writing Room',
        468,
        260,
        'pen',
        'Titanic',
        'The writing desk faces the passage.',
        1.28
      ),
      local(
        'Purser’s Desk',
        550,
        213,
        'suitcase',
        'Titanic',
        'Ask about dinner reservations here.',
        1.28
      ),
      local('Suite B-56', 290, 343, 'bed', 'Titanic', 'An outside cabin with two portholes.', 1.28),
      local(
        'Sitting Room',
        420,
        240,
        'armchair',
        'Titanic',
        'Tea is served at the round table.',
        2.06
      ),
      local(
        'Bedchamber',
        349,
        254,
        'bed',
        'Titanic',
        'The cabin steward turns down the bed at eight.',
        2.06
      ),
      local(
        'Private Bath',
        451,
        274,
        'bathtub',
        'Titanic',
        'The tub has separate saltwater and freshwater taps.',
        2.06
      ),
      local(
        'Suite Entrance',
        397,
        211,
        'door',
        'Titanic',
        'Find your brass key at the front desk.',
        2.06
      ),
      local(
        'Clock Landing',
        603,
        217,
        'clock',
        'Grand Staircase',
        'Passengers meet here before dinner.',
        1.96,
        'right'
      ),
      local(
        'Window Table',
        70,
        201,
        'coffee',
        'Café Parisien',
        'Ask the steward for the table by the glass.',
        1.96,
        'left'
      ),
      local(
        'Writing Desk',
        186,
        219,
        'pen',
        'Reading Room',
        'Ship stationery is kept in the drawer.',
        1.96,
        'left'
      ),
      local(
        'Deck Chairs',
        269,
        120,
        'chair',
        'Port Promenade',
        'Blankets are available from the steward.',
        1.96,
        'left'
      ),
      local(
        'Boat Deck Steps',
        532,
        389,
        'stairs',
        'Starboard Promenade',
        'The stair rises one level.',
        1.96,
        'right'
      ),
      local(
        'Piano',
        69,
        330,
        'piano-keys',
        'Music Salon',
        'The pianist takes requests after dinner.',
        1.96,
        'left'
      ),
      local(
        'Steward’s Pantry',
        330,
        164,
        'fork-knife',
        'Titanic',
        'The steward collects breakfast requests here.',
        1.28
      ),
      local(
        'Afternoon Tea',
        459,
        341,
        'coffee',
        'Titanic',
        'Tea is brought to your suite on a silver tray.',
        1.28
      ),
    ],
    labels: [
      ['Port Side', 203, 90, 'water', 0],
      ['Starboard Side', 561, 424, 'water'],
      ['North Atlantic', 514, 65, 'water'],
      ['First Class', 375, 165, 'area'],
      ['Aft', 63, 121, 'area'],
      ['Forward', 672, 117, 'area'],
      ['Starboard Passage', 341, 300, 'road', 0, 1.28],
      ['Port Passage', 472, 205, 'road', 0, 1.25],
      ['Suite Passage', 401, 205, 'road', 0, 2.1],
      ['Private Corridor', 408, 299, 'road', 0, 2.08],
      ['Aft Passage', 249, 237, 'road', 90, 1.58],
    ],
  },
  {
    id: 'atlantis',
    cover: '/images/atlantis/home.webp',
    title: 'Crystal Villa',
    location: 'Inner Harbor, Atlantis',
    year: 'c. 9600 BCE',
    home: [374, 218],
    transport: 'sailboat',
    layer: 'Canal routes',
    color: '#105e68',
    trail: '#046673',
    meters: 1.15,
    intro:
      'Cross the marble bridges on foot or take a skiff between the rings. Morning boats bring fruit and flowers in through the west harbor.',
    points: [
      place(
        'Temple of the Tides',
        179,
        216,
        'columns',
        '5 min walk',
        'Cross the west bridge and follow the steps between the two cypresses.',
        [
          [330, 237],
          [274, 242],
          [225, 239],
        ]
      ),
      place(
        'East Rotunda',
        580,
        219,
        'flower-lotus',
        '6 min walk',
        'The open colonnade has a clear view of boats coming through the east gate.',
        [
          [422, 230],
          [482, 239],
          [531, 242],
        ]
      ),
      place(
        'Harbor Gardens',
        376,
        401,
        'flower',
        '4 min walk',
        'The garden circle sits right between the bridges. The roses open early here.',
        [
          [389, 277],
          [376, 322],
          [376, 366],
        ]
      ),
      place(
        'West Landing',
        60,
        293,
        'anchor',
        '9 min by skiff',
        'The market boats pull in under the harbor arch before sunrise.',
        [
          [291, 223],
          [230, 230],
          [161, 249],
          [105, 245],
        ]
      ),
      place(
        'East Harbor',
        703,
        267,
        'sailboat',
        '10 min by skiff',
        'A little fleet of sailing boats ties up beside the breakwater.',
        [
          [449, 226],
          [516, 245],
          [584, 259],
          [633, 238],
        ]
      ),
      place(
        'North Arcade',
        380,
        91,
        'columns',
        '4 min walk',
        'Sheltered stalls line the curved path above the inner canal.',
        [
          [354, 172],
          [375, 136],
        ]
      ),
      local(
        'West Fountain',
        288,
        267,
        'drop',
        'Atlantis',
        'A low marble rim circles the spring.',
        1.28
      ),
      local(
        'Upper Orchard',
        326,
        169,
        'tree',
        'Atlantis',
        'The trees here bear golden fruit.',
        1.28
      ),
      local(
        'North Landing',
        377,
        133,
        'anchor',
        'Atlantis',
        'Boats from the northern arcade tie up here.',
        1.28
      ),
      local(
        'Canal Stairs',
        485,
        237,
        'stairs',
        'Atlantis',
        'Take the white steps down to the water.',
        1.28
      ),
      local(
        'Crystal Pool',
        404,
        265,
        'waves',
        'Atlantis',
        'The crystal lining catches the morning light.',
        2.06
      ),
      local(
        'Citrus Court',
        339,
        225,
        'orange-slice',
        'Atlantis',
        'Breakfast is served beneath the trees.',
        2.06
      ),
      local(
        'Violet Loggia',
        422,
        213,
        'flower',
        'Atlantis',
        'The loggia looks east across the inner canal.',
        2.06
      ),
      local(
        'South Path',
        368,
        302,
        'footprints',
        'Atlantis',
        'A path leads between the garden walls.',
        2.06
      ),
      local(
        'West Portico',
        191,
        239,
        'columns',
        'Temple of the Tides',
        'A colonnade faces the landing.',
        1.96,
        'right'
      ),
      local(
        'Moon Steps',
        574,
        250,
        'stairs',
        'East Rotunda',
        'The pier is cool after sunset.',
        1.96,
        'left'
      ),
      local(
        'Rose Court',
        356,
        405,
        'flower',
        'Harbor Gardens',
        'Seek out the last pink blooms.',
        1.96,
        'left'
      ),
      local(
        'Beacon Tower',
        40,
        319,
        'lighthouse',
        'West Landing',
        'A small beacon marks the way home.',
        1.96,
        'left'
      ),
      local(
        'East Pier',
        673,
        247,
        'boat',
        'East Harbor',
        'Water taxis turn at this jetty.',
        1.96,
        'left'
      ),
      local(
        'Temple Court',
        380,
        54,
        'columns',
        'North Arcade',
        'A line of cypress trees divides the court.',
        1.96,
        'right'
      ),
      local(
        'North Bridge',
        377,
        116,
        'bridge',
        'Atlantis',
        'A single arch links the arcade to the gardens.',
        1.28
      ),
      local(
        'Colonnade',
        371,
        236,
        'columns',
        'Atlantis',
        'An open gallery looks out over the pool.',
        2.06
      ),
      local(
        'Fig Garden',
        390,
        195,
        'tree',
        'Atlantis',
        'The first fruit ripens in the little walled garden.',
        2.06
      ),
    ],
    labels: [
      ['Outer Ring', 143, 143, 'area', -44],
      ['Inner Canal', 457, 156, 'water', 28],
      ['Cypress Ward', 222, 313, 'area', 41],
      ['East Canal', 612, 354, 'water', -46],
      ['South Arcade', 468, 378, 'area', -31],
      ['West Bridge', 229, 239, 'road', -1, 1.5],
      ['South Bridge', 375, 349, 'road', -85, 1.5],
      ['North Gardens', 378, 166, 'minor', 0, 1.4],
      ['North Quay', 479, 90, 'road', 35],
      ['Harbor Road', 138, 95, 'road', -58],
      ['Villa Walk', 377, 266, 'road', -90, 1.82],
      ['Garden Path', 400, 184, 'road', 5, 1.72],
      ['Cypress Walk', 312, 202, 'road', -64, 1.84],
      ['West Arcade', 325, 238, 'road', 0, 1.62],
      ['East Arcade', 434, 238, 'road', 0, 1.93],
    ],
  },
  {
    id: 'bermuda',
    cover: '/images/bermuda-platform/home.webp',
    title: 'Research Platform',
    location: 'Bermuda Triangle, North Atlantic',
    year: '1953 CE (?)',
    home: [367, 238],
    transport: 'boat',
    layer: 'Launch routes',
    color: '#074e70',
    trail: '#073e74',
    meters: 9,
    intro:
      'The crew takes the launch to the reef at first light. On the return trip, compare your watch with the clock in the radio room.',
    points: [
      place(
        'West Reef',
        118,
        167,
        'fish',
        '12 min by boat',
        'The biologists take their morning count where the coral meets deeper water.',
        [
          [424, 259],
          [385, 281],
          [283, 258],
          [209, 227],
        ]
      ),
      place(
        'Sounding Station',
        541,
        242,
        'waves',
        '8 min by boat',
        'Listen for the echo from the slope of the canyon.',
        [
          [424, 259],
          [474, 262],
        ]
      ),
      place(
        'South Shoal',
        271,
        319,
        'flask',
        '7 min by boat',
        'The launch stops here to fill a rack of seawater samples.',
        [
          [424, 259],
          [399, 294],
          [327, 307],
        ]
      ),
      place(
        'Buoy Seven',
        707,
        201,
        'lifebuoy',
        '16 min by boat',
        'The logbook says this buoy drifts a few feet east each Thursday.',
        [
          [424, 259],
          [535, 243],
          [621, 210],
        ]
      ),
      place(
        'Coral Bank',
        474,
        415,
        'fish-simple',
        '9 min by boat',
        'A shallow ridge arcs along the southern edge of the survey area.',
        [
          [424, 259],
          [451, 324],
          [491, 371],
        ]
      ),
      place(
        'North Shoal',
        391,
        87,
        'binoculars',
        '10 min by boat',
        'Watch the whitecaps break over the reef from the bow of the boat.',
        [
          [424, 259],
          [449, 198],
          [430, 135],
        ]
      ),
      local('Survey Launch', 425, 260, 'boat', 'Bermuda', 'Two canvas seats face the deck.', 1.28),
      local(
        'Sample Buoy',
        326,
        183,
        'flask',
        'Bermuda',
        'The team records surface temperatures every hour.',
        1.28
      ),
      local(
        'Drift Line',
        304,
        288,
        'waves',
        'Bermuda',
        'The current bends east by the submerged reef.',
        1.28
      ),
      local(
        'North Transect',
        423,
        175,
        'compass',
        'Bermuda',
        'This is the first sampling line of the day.',
        1.28
      ),
      local(
        'Weather Dome',
        355,
        215,
        'cloud',
        'Bermuda',
        'The dome houses the instruments that record the squalls.',
        2.06
      ),
      local('Launch Jetty', 404, 248, 'anchor', 'Bermuda', 'Tie up beside the orange cleat.', 2.06),
      local(
        'Tide Gauge',
        348,
        246,
        'ruler',
        'Bermuda',
        'The dark stripe marks last night’s high tide.',
        2.06
      ),
      local(
        'Radio Float',
        381,
        274,
        'radio',
        'Bermuda',
        'The receiver still picks up yesterday’s weather report.',
        2.06
      ),
      local(
        'Coral Head',
        142,
        183,
        'fish',
        'West Reef',
        'Small fish move along the outer ledge.',
        1.96,
        'right'
      ),
      local(
        'Canyon Lip',
        522,
        265,
        'waves',
        'Sounding Station',
        'The seabed drops steeply to the east.',
        1.96,
        'left'
      ),
      local(
        'Shallow Bank',
        305,
        331,
        'fish',
        'South Shoal',
        'The water here is the color of glass.',
        1.96,
        'right'
      ),
      local(
        'East Eddy',
        675,
        195,
        'wind',
        'Buoy Seven',
        'Watch the white foam turn a slow circle.',
        1.96,
        'left'
      ),
      local(
        'Reef Edge',
        450,
        400,
        'fish',
        'Coral Bank',
        'The coral ends in a narrow finger.',
        1.96,
        'left'
      ),
      local(
        'North Buoy',
        367,
        102,
        'lifebuoy',
        'North Shoal',
        'The bell chimes every time a wave passes.',
        1.96,
        'left'
      ),
    ],
    labels: [
      ['North Atlantic', 531, 120, 'water', -18],
      ['Shelf Break', 484, 182, 'minor', -24],
      ['Bermuda Rise', 238, 190, 'area', -36],
      ['Deep Channel', 592, 303, 'water', -40],
      ['Shallow Bank', 120, 288, 'water', -25],
      ['South Reef', 201, 408, 'minor', -20],
      ['Eastern Wall', 660, 120, 'minor', -42],
      ['−50 m', 192, 246, 'road', -25, 1.3],
      ['−200 m', 481, 299, 'road', 20, 1.3],
      ['−500 m', 562, 205, 'road', -42, 1.45],
      ['−100 m', 300, 206, 'road', -45, 1.6],
      ['−20 m', 203, 332, 'road', 33],
      ['−350 m', 542, 153, 'road', -24],
      ['North Mooring', 389, 179, 'minor', -5, 1.5],
      ['−80 m', 320, 263, 'road', 34, 1.68],
      ['−150 m', 426, 215, 'road', -42, 1.91],
      ['Buoy Line', 472, 203, 'road', 30, 1.67],
      ['South Mooring', 411, 272, 'minor', -6, 1.98],
    ],
  },
  {
    id: 'persia',
    cover: '/images/alexander-camp/home.webp',
    title: 'Alexander’s Campaign Tent',
    location: 'Zagros Foothills, Persia',
    year: '330 BCE',
    home: [367, 221],
    transport: 'person-simple-walk',
    layer: 'Camp trails',
    color: '#67401f',
    trail: '#953b23',
    meters: 2.2,
    intro:
      'The camp sits on a low rise above the stream. Follow the footpath down to the ford or climb past the sheep to the spring.',
    points: [
      place(
        'Stone Ford',
        201,
        256,
        'waves',
        '7 min walk',
        'Flat stones lead across the stream to a patchwork of orchard terraces.',
        [
          [324, 215],
          [276, 208],
          [224, 233],
        ]
      ),
      place(
        'Upper Pasture',
        644,
        118,
        'horse',
        '14 min walk',
        'The horses graze along the path below the ridge.',
        [
          [446, 255],
          [489, 277],
          [573, 221],
          [604, 184],
          [559, 138],
          [590, 102],
        ]
      ),
      place(
        'East Crossing',
        487,
        330,
        'footprints',
        '6 min walk',
        'The short way to the meadow on the opposite bank.',
        [
          [423, 244],
          [483, 277],
          [496, 300],
        ]
      ),
      place(
        'Orchard Terraces',
        125,
        316,
        'plant',
        '11 min walk',
        'Dry stone walls keep the rows of fruit trees level.',
        [
          [292, 209],
          [226, 231],
          [200, 257],
          [168, 282],
        ]
      ),
      place(
        'Rock Spring',
        501,
        78,
        'drop',
        '9 min walk',
        'Water pours from a cleft in the outcrop.',
        [
          [317, 177],
          [387, 164],
          [449, 130],
          [490, 113],
        ]
      ),
      place(
        'Olive Grove',
        498,
        204,
        'tree',
        '5 min walk',
        'Rest in the patch of shade beyond the last tents.',
        [
          [430, 185],
          [466, 193],
        ]
      ),
      local(
        'Horse Lines',
        283,
        222,
        'horse',
        'Persia',
        'The horses are led to water before sunrise.',
        1.28
      ),
      local('Dyers’ Tents', 442, 257, 'tent', 'Persia', 'Crimson rugs lie out to dry.', 1.28),
      local(
        'Bread Hearth',
        322,
        197,
        'bread',
        'Persia',
        'Flatbread bakes against warm stone.',
        1.28
      ),
      local(
        'Stream Path',
        346,
        290,
        'waves',
        'Persia',
        'Follow the shaded bank toward the ford.',
        1.28
      ),
      local(
        'Map Table',
        350,
        245,
        'map-trifold',
        'Persia',
        'A leather case holds a roll of parchment.',
        2.06
      ),
      local(
        'Water Jars',
        389,
        238,
        'drop',
        'Persia',
        'Clay keeps water cool through the afternoon.',
        2.06
      ),
      local(
        'Linen Tent',
        401,
        199,
        'tent',
        'Persia',
        'Clean cloth is kept under the awning.',
        2.06
      ),
      local('Fire Circle', 327, 231, 'campfire', 'Persia', 'Arrive just before supper.', 2.06),
      local(
        'Stepping Stones',
        184,
        276,
        'footprints',
        'Stone Ford',
        'Flat rocks span the narrowest channel.',
        1.96,
        'left'
      ),
      local(
        'Shepherd’s Path',
        613,
        135,
        'signpost',
        'Upper Pasture',
        'A narrow track crosses the high pasture.',
        1.96,
        'left'
      ),
      local(
        'River Willows',
        446,
        320,
        'tree',
        'East Crossing',
        'Listen to the river under the branches.',
        1.96,
        'left'
      ),
      local(
        'Fig Trees',
        151,
        301,
        'tree',
        'Orchard Terraces',
        'The trees grow on a stone terrace.',
        1.96,
        'right'
      ),
      local(
        'Lower Pool',
        483,
        105,
        'drop',
        'Rock Spring',
        'Moss rings the cool spring.',
        1.96,
        'left'
      ),
      local(
        'Picnic Rock',
        477,
        220,
        'mountains',
        'Olive Grove',
        'The rock stays cool beneath the trees.',
        1.96,
        'left'
      ),
    ],
    labels: [
      ['High Pass', 268, 103, 'area', 12],
      ['River Meadow', 327, 351, 'area', 13],
      ['East Ridge', 636, 266, 'area', -35],
      ['West Bank', 133, 232, 'minor', 30],
      ['Camp Trail', 280, 181, 'road', -23, 1.34],
      ['Spring Path', 436, 143, 'road', -30, 1.47],
      ['South Loop', 372, 388, 'minor', 10],
      ['Valley Road', 232, 209, 'road', -1],
      ['East Track', 466, 265, 'road', 27, 1.25],
      ['Ridge Path', 374, 169, 'road', -12, 1.7],
      ['Camp Road', 401, 235, 'road', 23, 1.9],
      ['Grazing Fields', 285, 285, 'minor', -9, 1.55],
      ['River Path', 315, 381, 'road', -28, 1.34],
    ],
  },
  {
    id: 'agra',
    cover: '/images/neighborhoods/agra-stay.webp',
    title: 'Shah Jahan’s Marble Suite',
    location: 'Yamuna Riverfront, Agra',
    year: '1650 CE',
    home: [376, 251],
    transport: 'person-simple-walk',
    layer: 'Garden walks',
    color: '#704227',
    trail: '#904721',
    meters: 5,
    intro:
      'Walk through the gardens to the river stairs. From the boat, the white marble of the mausoleum catches the last light.',
    points: [
      place(
        'Agra Fort',
        177,
        250,
        'columns',
        '16 min walk',
        'Shaded arches surround the geometric gardens within the red sandstone walls.',
        [
          [337, 234],
          [289, 217],
          [250, 228],
          [211, 230],
        ]
      ),
      place(
        'Taj Mahal',
        607,
        248,
        'columns',
        '14 min by boat',
        'Cross the Yamuna to see the marble mausoleum and its garden while work on the complex continues.',
        [
          [419, 271],
          [471, 275],
          [504, 285],
          [533, 319],
          [601, 311],
        ]
      ),
      place(
        'River Steps',
        398,
        303,
        'boat',
        '5 min walk',
        'The river stairs lead to the ferrymen’s boats.',
        [[393, 276]]
      ),
      place(
        'Marble Court',
        246,
        249,
        'flower',
        '12 min walk',
        'Look for carved flowers along the marble screens.',
        [
          [330, 215],
          [285, 212],
          [257, 228],
        ]
      ),
      place(
        'South Garden',
        538,
        418,
        'tree',
        '19 min by boat',
        'An enclosed orchard lies south of the garden walls.',
        [
          [398, 303],
          [456, 336],
          [487, 364],
        ]
      ),
      place(
        'Delhi Gate',
        91,
        146,
        'columns',
        '26 min walk',
        'The stone approach leads toward a pair of round towers.',
        [
          [312, 205],
          [260, 173],
          [186, 140],
          [147, 119],
        ]
      ),
      local(
        'Cypress Walk',
        334,
        230,
        'tree-evergreen',
        'Agra',
        'Tall cypresses line the path.',
        1.28
      ),
      local(
        'Garden Pavilion',
        328,
        286,
        'columns',
        'Agra',
        'A white pavilion overlooks the trees.',
        1.28
      ),
      local('River Terrace', 391, 207, 'waves', 'Agra', 'Look across the river bend.', 1.28),
      local(
        'Boat Landing',
        511,
        268,
        'boat',
        'Agra',
        'The ferryman waits by the garden wall.',
        1.28
      ),
      local('Marble Pool', 362, 273, 'drop', 'Agra', 'A narrow pool reflects the dome.', 2.06),
      local(
        'East Veranda',
        396,
        255,
        'armchair',
        'Agra',
        'A shaded gallery overlooks the water.',
        2.06
      ),
      local(
        'Lime Orchard',
        346,
        256,
        'tree',
        'Agra',
        'Green fruit perfumes the enclosed court.',
        2.06
      ),
      local('Jasmine Gate', 375, 224, 'flower', 'Agra', 'Evening flowers frame the gateway.', 2.06),
      local(
        'Anguri Bagh',
        191,
        265,
        'flower',
        'Agra Fort',
        'The garden lies within the sandstone walls.',
        1.96,
        'right'
      ),
      local(
        'Reflecting Channel',
        607,
        289,
        'drop',
        'Taj Mahal',
        'The channel reflects the central dome.',
        1.96,
        'right'
      ),
      local(
        'Ferry Mooring',
        386,
        326,
        'anchor',
        'River Steps',
        'Boats wait at the sheltered bend.',
        1.96,
        'left'
      ),
      local(
        'Carved Screens',
        256,
        217,
        'columns',
        'Marble Court',
        'Sunlight falls through marble latticework.',
        1.96,
        'right'
      ),
      local(
        'Fruit Terrace',
        569,
        411,
        'tree',
        'South Garden',
        'A wall shelters the orchard.',
        1.96,
        'right'
      ),
      local(
        'Fort Wall',
        122,
        154,
        'columns',
        'Delhi Gate',
        'The sandstone is warm in the afternoon.',
        1.96,
        'right'
      ),
    ],
    labels: [
      ['Yamuna River', 446, 248, 'water', 82],
      ['Old City', 207, 89, 'area', -12],
      ['Sandbank', 381, 127, 'minor', -29],
      ['Charbagh', 613, 300, 'minor'],
      ['Orchard Lane', 311, 301, 'road', -35, 1.48],
      ['South Bank', 215, 382, 'area', -18],
      ['Moonlight Gardens', 517, 61, 'area', -4],
      ['Fort Road', 269, 178, 'road', 31],
      ['Quay Road', 350, 342, 'road', -25, 1.28],
      ['Garden Causeway', 325, 231, 'road', 21, 1.56],
      ['River Walk', 390, 284, 'road', 67, 2.01],
      ['West Arcade', 289, 218, 'road', -36, 1.95],
      ['Ferry Crossing', 452, 321, 'road', 9, 1.52],
    ],
  },
  {
    id: 'tokyo',
    cover: '/images/neighborhoods/tokyo-stay.webp',
    title: 'Neo-Showa Capsule Pod',
    location: 'Parallel Tokyo, Japan',
    year: '2087 CE',
    home: [351, 222],
    transport: 'person-simple-walk',
    layer: 'Walking routes',
    color: '#564476',
    trail: '#875192',
    meters: 1.9,
    intro:
      'The monorail curves around the capsule towers. Under the tracks, a covered arcade runs from the station to the late-night noodle shops.',
    points: [
      place(
        'Loop Line Station',
        528,
        226,
        'train',
        '6 min walk',
        'Glass lifts climb to the platform. The last carriage has a window facing the river.',
        [
          [380, 259],
          [412, 256],
          [455, 231],
        ]
      ),
      place(
        'Canal Bridge',
        71,
        255,
        'bridge',
        '9 min walk',
        'The little red pedestrian bridge is a favorite place to watch the boats.',
        [
          [307, 241],
          [252, 222],
          [180, 252],
          [132, 240],
        ]
      ),
      place(
        'Sakura Shrine',
        697,
        183,
        'flower',
        '12 min walk',
        'Follow the stone lanterns uphill through the cherry trees.',
        [
          [380, 259],
          [411, 248],
          [469, 230],
          [542, 275],
          [600, 306],
          [657, 296],
          [693, 245],
        ]
      ),
      place(
        'Showa Arcade',
        542,
        314,
        'game-controller',
        '7 min walk',
        'Vintage games take round brass tokens at the end of the covered street.',
        [
          [381, 295],
          [415, 349],
          [494, 339],
        ]
      ),
      place(
        'Paper Lantern Market',
        205,
        164,
        'storefront',
        '5 min walk',
        'The stalls sell printed postcards of a Tokyo that never was.',
        [
          [307, 242],
          [243, 226],
          [242, 166],
        ]
      ),
      place(
        'South Tram Stop',
        201,
        353,
        'tram',
        '6 min walk',
        'The streetcar stops beneath the elevated line.',
        [
          [382, 297],
          [310, 323],
          [242, 328],
        ]
      ),
      local(
        'Capsule Tower 01',
        297,
        173,
        'buildings',
        'Tokyo',
        'This older tower has a public roof garden.',
        1.28
      ),
      local(
        'Night Ramen',
        424,
        210,
        'bowl-steam',
        'Tokyo',
        'A narrow counter sits beside the window.',
        1.28
      ),
      local(
        'Record House',
        312,
        276,
        'vinyl-record',
        'Tokyo',
        'The upstairs racks hold original Showa pressings.',
        1.28
      ),
      local(
        'Lantern Alley',
        404,
        300,
        'lamp',
        'Tokyo',
        'Lanterns swing under the passing train.',
        1.28
      ),
      local(
        'Roof Garden',
        333,
        201,
        'plant',
        'Tokyo',
        'Look across the tiles from the roof.',
        2.06
      ),
      local(
        'Bathhouse',
        381,
        251,
        'bathtub',
        'Tokyo',
        'The morning session is the quietest.',
        2.06
      ),
      local(
        'Pocket Park',
        319,
        241,
        'tree',
        'Tokyo',
        'A tiny green space between the towers.',
        2.06
      ),
      local('Kissaten', 390, 202, 'coffee', 'Tokyo', 'Try the hand-dripped house coffee.', 2.06),
      local(
        'Platform 2',
        557,
        222,
        'train',
        'Loop Line Station',
        'The outer loop train leaves every six minutes.',
        1.96,
        'right'
      ),
      local(
        'Red Lantern Pier',
        105,
        268,
        'boat',
        'Canal Bridge',
        'The last ferry waits for the evening train.',
        1.96,
        'right'
      ),
      local(
        'Torii Gate',
        685,
        231,
        'signpost',
        'Sakura Shrine',
        'Follow the stone path through the gate.',
        1.96,
        'left'
      ),
      local(
        'Game Room',
        520,
        330,
        'game-controller',
        'Showa Arcade',
        'The tokens also work upstairs.',
        1.96,
        'left'
      ),
      local(
        'Paper Mill',
        205,
        136,
        'storefront',
        'Paper Lantern Market',
        'A narrow workshop behind the market.',
        1.96,
        'right'
      ),
      local(
        'South Crossing',
        232,
        333,
        'tram',
        'South Tram Stop',
        'The crossing sits under the rail curve.',
        1.96,
        'right'
      ),
    ],
    labels: [
      ['Canal District', 172, 211, 'area', -16],
      ['Shrine Gardens', 663, 258, 'minor', -35],
      ['East Arcade', 513, 154, 'minor', -19],
      ['Loop Line', 451, 280, 'road', -24],
      ['Canal Walk', 128, 307, 'road', 62, 1.28],
      ['Capsule Row', 318, 202, 'road', -31, 1.6],
      ['South Quarter', 411, 399, 'area', -7],
      ['Market Street', 275, 230, 'road', 18],
      ['Shrine Road', 580, 233, 'road', 8],
      ['Sakura Avenue', 392, 150, 'road', 79, 1.29],
      ['Station Street', 427, 242, 'road', -21, 1.4],
      ['Ginza Lane', 344, 250, 'road', 14, 1.83],
      ['Lantern Street', 327, 255, 'road', 36, 2.15],
      ['Canal Street', 158, 246, 'road', 14, 1.52],
    ],
  },
  {
    id: 'berlin',
    cover: '/images/berlin-safehouse/home.webp',
    title: 'Resistance Safehouse Loft',
    location: 'Mitte, Berlin, Germany',
    year: '1944',
    home: [324, 245],
    transport: 'person-simple-walk',
    layer: 'Walking routes',
    color: '#674639',
    trail: '#78402d',
    meters: 2.4,
    intro:
      'The loft looks over a cobbled courtyard behind a bookshop. Walk across the square to the bakery, or follow the river to Museum Island.',
    points: [
      place(
        'Linden Square',
        377,
        254,
        'tree',
        '2 min walk',
        'A row of linden trees shades the benches around the small square.',
        [[342, 246]]
      ),
      place(
        'Spree Bridge',
        294,
        105,
        'bridge',
        '6 min walk',
        'The bridge offers a view down the river toward the domes.',
        [
          [340, 225],
          [319, 169],
        ]
      ),
      place(
        'Museum Island',
        517,
        106,
        'columns',
        '11 min walk',
        'From the south bank you can see the outline of the cathedral beyond the trees.',
        [
          [409, 241],
          [457, 125],
          [491, 126],
        ]
      ),
      place(
        'Courtyard Bakery',
        124,
        260,
        'bread',
        '7 min walk',
        'Look for stacked wooden trays in the courtyard off the long street.',
        [
          [320, 206],
          [267, 215],
          [198, 209],
          [191, 261],
        ]
      ),
      place(
        'Tram Square',
        492,
        251,
        'tram',
        '6 min walk',
        'A sheltered stop stands beneath the corner windows.',
        [
          [376, 251],
          [430, 251],
        ]
      ),
      place(
        'Railway Arches',
        564,
        463,
        'train',
        '11 min walk',
        'An elevated line passes over a row of small shops.',
        [
          [405, 250],
          [451, 373],
          [511, 360],
          [538, 400],
        ]
      ),
      local(
        'Bookbindery',
        260,
        267,
        'books',
        'Berlin',
        'The courtyard workshop repairs old travel guides.',
        1.28
      ),
      local(
        'Print Shop',
        315,
        183,
        'newspaper',
        'Berlin',
        'The front window displays alphabet samples.',
        1.28
      ),
      local(
        'Corner Grocery',
        410,
        305,
        'basket',
        'Berlin',
        'The shop stands at the southern end of the square.',
        1.28
      ),
      local(
        'Courtyard Garden',
        291,
        354,
        'tree',
        'Berlin',
        'Two chestnut trees shelter the courtyard.',
        1.28
      ),
      local(
        'Bookshop',
        303,
        248,
        'books',
        'Berlin',
        'A narrow staircase climbs from the shop to the loft.',
        2.06
      ),
      local(
        'Bicycle Shed',
        327,
        270,
        'bicycle',
        'Berlin',
        'The old bike leans against the wall.',
        2.06
      ),
      local(
        'Attic Stairs',
        342,
        232,
        'stairs',
        'Berlin',
        'The wooden stairs creak on the last landing.',
        2.06
      ),
      local(
        'Linden Corner',
        316,
        219,
        'storefront',
        'Berlin',
        'Look for the carved lintel above the shop.',
        2.06
      ),
      local(
        'Market Stalls',
        389,
        273,
        'basket',
        'Linden Square',
        'Apples appear here in the autumn.',
        1.96,
        'right'
      ),
      local(
        'River Quay',
        320,
        119,
        'anchor',
        'Spree Bridge',
        'A stone walkway follows the bank.',
        1.96,
        'right'
      ),
      local(
        'Cathedral',
        511,
        73,
        'columns',
        'Museum Island',
        'The domes rise above the island.',
        1.96,
        'left'
      ),
      local(
        'Bread Counter',
        104,
        252,
        'bread',
        'Courtyard Bakery',
        'The rye loaves sell out first.',
        1.96,
        'left'
      ),
      local(
        'Tram Shelter',
        537,
        245,
        'tram',
        'Tram Square',
        'A covered stop on the east side of the square.',
        1.96,
        'right'
      ),
      local(
        'Viaduct',
        599,
        453,
        'train',
        'Railway Arches',
        'The train bends around the southern blocks.',
        1.96,
        'right'
      ),
    ],
    labels: [
      ['Spree', 190, 106, 'water', 4],
      ['Mitte', 143, 203, 'area', -2],
      ['Museum Quarter', 558, 169, 'area', 8],
      ['South Courtyards', 315, 370, 'area', -22],
      ['River Walk', 224, 143, 'road', -8, 1.38],
      ['Lindenplatz', 394, 277, 'road', 0, 1.54],
      ['Unter den Linden', 224, 259, 'road', -3],
      ['Friedrichstraße', 318, 167, 'road', 69],
      ['Leipziger Straße', 298, 332, 'road', -1, 1.46],
      ['Marktstraße', 452, 251, 'road', 0, 1.24],
      ['Gartenweg', 298, 209, 'road', -9, 1.62],
      ['Lindenstraße', 353, 288, 'road', 79, 1.97],
      ['Brückenweg', 421, 211, 'road', -67, 1.54],
    ],
  },
  {
    id: 'area',
    title: 'Classified Barracks',
    location: 'Groom Lake, Nevada, United States',
    year: '1962 CE',
    home: [352, 224],
    transport: 'person-simple-walk',
    layer: 'Walking routes',
    color: '#72482c',
    trail: '#88512e',
    meters: 3.2,
    intro:
      'At the edge of the dry lake, the diner serves breakfast until noon. The observatory keeps its own hours, according to a clock that runs backwards.',
    points: [
      place(
        'Silver Saucer Diner',
        410,
        263,
        'coffee',
        '4 min walk',
        'The cook makes a very good pie and never asks which planet you came from.',
        [
          [352, 251],
          [374, 284],
        ]
      ),
      place(
        'Hilltop Observatory',
        84,
        137,
        'telescope',
        '15 min walk',
        'On clear evenings a brass telescope is set up on the terrace.',
        [
          [302, 248],
          [273, 287],
          [193, 287],
          [178, 266],
          [100, 243],
          [66, 200],
        ]
      ),
      place(
        'Water Tower',
        485,
        220,
        'drop',
        '6 min walk',
        'A white tower casts the longest shadow in the village.',
        [
          [385, 198],
          [443, 200],
        ]
      ),
      place(
        'Lakeside Stop',
        579,
        180,
        'bus',
        '10 min walk',
        'The minibus leaves a trail of fine white dust across the plain.',
        [
          [383, 252],
          [404, 289],
          [505, 293],
          [530, 226],
        ]
      ),
      place(
        'Recreation Hall',
        243,
        257,
        'film-reel',
        '5 min walk',
        'Thursday’s matinee is another film about visitors from space.',
        [
          [344, 245],
          [293, 243],
        ]
      ),
      place(
        'South Cabins',
        312,
        315,
        'house',
        '4 min walk',
        'The porches here face the evening sun.',
        [
          [353, 287],
          [312, 291],
        ]
      ),
      local(
        'Guest Lounge',
        289,
        255,
        'armchair',
        'Area 51',
        'A stack of old magazines stands next to the jukebox.',
        1.28
      ),
      local(
        'Ice Machine',
        375,
        296,
        'snowflake',
        'Area 51',
        'The machine only makes very round ice.',
        1.28
      ),
      local(
        'Desert Garden',
        432,
        213,
        'plant',
        'Area 51',
        'The host waters the cacti on Thursdays.',
        1.28
      ),
      local('Guest Laundry', 441, 321, 'coat-hanger', 'Area 51', 'The dryer takes nickels.', 1.28),
      local('Cabin Three', 385, 223, 'bed', 'Area 51', 'The windows face the desert.', 2.06),
      local(
        'Post Box',
        351,
        255,
        'envelope',
        'Area 51',
        'Letters leave on the afternoon bus.',
        2.06
      ),
      local('Cabin One', 321, 225, 'house', 'Area 51', 'The first porch in a row of three.', 2.06),
      local(
        'Star Deck',
        366,
        199,
        'sparkle',
        'Area 51',
        'The host supplies an old foldout star chart.',
        2.06
      ),
      local(
        'Pie Counter',
        386,
        265,
        'coffee',
        'Silver Saucer Diner',
        'Ask for a slice of the cherry pie.',
        1.96,
        'left'
      ),
      local(
        'Stargazing Bench',
        113,
        155,
        'binoculars',
        'Hilltop Observatory',
        'The seat faces the open sky.',
        1.96,
        'right'
      ),
      local(
        'Picnic Tables',
        461,
        241,
        'fork-knife',
        'Water Tower',
        'The water tower casts a patch of shade.',
        1.96,
        'left'
      ),
      local(
        'Salt Flats',
        598,
        203,
        'sun',
        'Lakeside Stop',
        'Weathered shafts of salt catch the light.',
        1.96,
        'right'
      ),
      local(
        'Record Player',
        220,
        264,
        'vinyl-record',
        'Recreation Hall',
        'The same single has played since Tuesday.',
        1.96,
        'left'
      ),
      local(
        'Laundry Line',
        341,
        320,
        'coat-hanger',
        'South Cabins',
        'Shirts dry in minutes in the heat.',
        1.96,
        'right'
      ),
    ],
    labels: [
      ['Dry Lake', 617, 310, 'area', -38],
      ['West Ridge', 130, 209, 'area', 34],
      ['Basin Road', 332, 118, 'road', -66],
      ['South Flats', 367, 381, 'area', 2],
      ['Main Street', 400, 292, 'road', 1, 1.5],
      ['Lake Road', 526, 247, 'road', -72, 1.58],
      ['Valley Road', 190, 286, 'road', 0],
      ['Ridge Track', 262, 192, 'road', 15, 1.34],
      ['Cabin Lane', 329, 248, 'road', 0, 1.57],
      ['North Road', 330, 202, 'road', 0, 1.57],
      ['Garden Walk', 429, 202, 'road', 0, 1.76],
      ['Camp Road', 302, 228, 'road', -90, 2.04],
    ],
  },
  {
    id: 'lascaux',
    title: 'Cave Dwelling',
    location: 'Vézère Valley, Lascaux',
    year: '15,000 BCE',
    home: [372, 240],
    transport: 'person-simple-walk',
    layer: 'Footpaths',
    color: '#524a20',
    trail: '#7f451c',
    meters: 1.9,
    intro:
      'The cave opens onto a clearing above the Vézère. Follow the tracks through the grass to a bend in the river where deer come to drink.',
    points: [
      place(
        'River Bend',
        304,
        372,
        'waves',
        '5 min walk',
        'Small white pebbles mark the high point of last spring’s flood.',
        [
          [358, 281],
          [326, 319],
        ]
      ),
      place(
        'Birch Grove',
        139,
        178,
        'tree',
        '9 min walk',
        'The pale trees stand just above a sheltered inlet.',
        [
          [324, 270],
          [243, 310],
          [183, 267],
        ]
      ),
      place(
        'Flint Ridge',
        609,
        153,
        'mountains',
        '9 min walk',
        'Bands of dark flint run through the exposed limestone.',
        [
          [417, 282],
          [547, 300],
          [589, 252],
          [602, 202],
        ]
      ),
      place(
        'Reindeer Crossing',
        552,
        306,
        'footprints',
        '6 min walk',
        'The river spreads thin enough here to see hoofprints in the silt.',
        [
          [408, 284],
          [478, 313],
        ]
      ),
      place(
        'Pine Hollow',
        450,
        130,
        'tree-evergreen',
        '6 min walk',
        'Pine needles soften the floor of the hollow.',
        [
          [419, 254],
          [491, 228],
          [493, 179],
        ]
      ),
      place(
        'West Bank',
        119,
        281,
        'fish',
        '10 min walk',
        'Small fish gather in the reeds by the shallows.',
        [
          [327, 306],
          [251, 314],
          [177, 258],
        ]
      ),
      local(
        'River Path',
        301,
        308,
        'footprints',
        'Lascaux',
        'The grass gives way to a gravel track.',
        1.28
      ),
      local(
        'Ochre Bank',
        312,
        196,
        'palette',
        'Lascaux',
        'A red seam appears beneath the limestone.',
        1.28
      ),
      local('Birch Pool', 489, 252, 'drop', 'Lascaux', 'A spring emerges from the rock.', 1.28),
      local(
        'High Shelf',
        423,
        196,
        'mountains',
        'Lascaux',
        'The ledge looks down over the clearing.',
        1.28
      ),
      local(
        'Outer Hearth',
        362,
        266,
        'campfire',
        'Lascaux',
        'The hearth is sheltered by the rock face.',
        2.06
      ),
      local(
        'Stone Bench',
        398,
        231,
        'mountains',
        'Lascaux',
        'A flat rock sits beside the entrance.',
        2.06
      ),
      local(
        'Hazel Stand',
        345,
        237,
        'plant',
        'Lascaux',
        'The nuts ripen at the end of summer.',
        2.06
      ),
      local(
        'Water Hollow',
        403,
        275,
        'drop',
        'Lascaux',
        'Rain gathers in the natural basin.',
        2.06
      ),
      local(
        'Gravel Bar',
        343,
        387,
        'waves',
        'River Bend',
        'Pale pebbles form a narrow spit.',
        1.96,
        'right'
      ),
      local(
        'Tree Line',
        164,
        164,
        'tree',
        'Birch Grove',
        'The grove thins toward the meadow.',
        1.96,
        'right'
      ),
      local(
        'Chalk Outcrop',
        655,
        123,
        'mountains',
        'Flint Ridge',
        'White rock emerges from the grass.',
        1.96,
        'right'
      ),
      local(
        'Animal Tracks',
        528,
        297,
        'footprints',
        'Reindeer Crossing',
        'The prints turn north at the stream.',
        1.96,
        'left'
      ),
      local(
        'Pine Stand',
        471,
        100,
        'tree-evergreen',
        'Pine Hollow',
        'The soft ground is carpeted with needles.',
        1.96,
        'right'
      ),
      local(
        'Fishing Pool',
        121,
        306,
        'fish',
        'West Bank',
        'The water deepens just beyond the bend.',
        1.96,
        'right'
      ),
    ],
    labels: [
      ['Vézère', 434, 364, 'water', -25],
      ['Limestone Hills', 307, 146, 'area', -18],
      ['High Meadow', 561, 195, 'area', -34],
      ['South Bank', 456, 427, 'minor', -18],
      ['Deer Trail', 248, 293, 'road', 20, 1.4],
      ['Spring Run', 530, 266, 'water', 51, 1.7],
      ['Meadow Trail', 474, 302, 'road', 13],
      ['Hill Path', 337, 262, 'road', -33, 1.46],
      ['River Track', 356, 290, 'road', -51, 1.77],
      ['Forest Path', 329, 165, 'road', -60, 1.67],
      ['Upper Gallery', 395, 214, 'minor', -11, 2.12],
      ['Spring Trail', 438, 267, 'road', -36, 2.01],
    ],
  },
];
