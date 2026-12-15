// The unit space is 760 by 506 2/3. Coordinates refer to the full map, never a viewport.
export type MapId = 'pandora' | 'mars' | 'moon' | 'nyc' | 'nile' | 'bay';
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
export type Place = ReturnType<typeof place>;
export type Neighborhood = {
  id: MapId;
  title: string;
  cover: string;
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
        ],
        'bottom'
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
        ],
        'bottom'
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
      ['W 10 St', 321, 226, 'road', -11],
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
        ],
        'bottom'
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
    ],
    labels: [
      ['Giza Plateau', 154, 152, 'area', -12],
      ['Floodplain', 367, 151, 'area', -5],
      ['Nile River', 545, 209, 'water', 68],
      ['East Bank', 648, 312, 'area', -12],
      ['Western Quarry', 108, 317, 'minor', -23],
      ['Royal Causeway', 228, 239, 'minor', 12, 1.5],
      ['Canal Gardens', 404, 296, 'minor', -10],
      ['North Fields', 327, 64, 'area', 3],
      ['Irrigation Channel', 630, 157, 'minor', -5, 1.2],
      ['Upper Bank', 297, 446, 'minor', 6],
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
        ],
        'bottom'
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
        ],
        'bottom'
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
    ],
  },
];
