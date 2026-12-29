import { stays, stayKeys, type StayKey } from '../../data/stays/catalog';
import type { Neighborhood, Place } from './places';
import type icons from './icons.json';

type Area = Pick<Neighborhood, 'home' | 'color' | 'meters' | 'labels' | 'points'> & {
  straightRoutes?: boolean;
  transport?: keyof typeof icons;
  layer?: string;
};

function stop(
  name: string,
  icon: keyof typeof icons,
  x: number,
  y: number,
  ride: string,
  note: string,
  via: Place['via'] = [],
  minZoom?: number
): Place {
  return { name, icon, x, y, ride, note, via, minZoom, side: y > 360 ? 'top' : 'bottom' };
}

// Coordinates use the same 760 × 506⅔ projection as the original maps.
// Each area includes three routes, then two smaller landmarks revealed on zoom.
const areas: Record<StayKey, Area> = {
  hogwarts: {
    home: [331, 161],
    color: '#634881',
    meters: 1.5,
    labels: [
      ['Black Lake', 99, 355, 'water', -70, 1],
      ['Castle Grounds', 442, 368, 'area', -15, 1.32],
    ],
    points: [
      stop(
        'Owlery',
        'bird',
        219,
        269,
        '5 min on foot',
        'The top landing has perches, envelopes and no handrail.',
        [[278, 222]]
      ),
      stop(
        'Covered Bridge',
        'bridge',
        507,
        284,
        '4 min on foot',
        'The last dry stretch on the way back from the grounds.',
        [[414, 253]]
      ),
      stop(
        'Gamekeeper’s Hut',
        'house',
        630,
        386,
        '8 min on foot',
        'An enormous kettle is usually on the boil.',
        [
          [405, 253],
          [556, 290],
        ]
      ),
      stop(
        'Clock Tower',
        'clock',
        368,
        74,
        'Seventh floor',
        'Wait for the pendulum to pass before posing for a photograph.',
        [],
        1.4
      ),
      stop(
        'Boathouse',
        'boat',
        179,
        179,
        'Lakeshore',
        'First years arrive here in September.',
        [],
        1.95
      ),
    ],
  },
  shire: {
    home: [340, 250],
    color: '#356438',
    meters: 1.85,
    labels: [
      ['The Hill', 247, 87, 'area', -14, 1],
      ['Bywater Pool', 652, 185, 'water', 65, 1.32],
    ],
    points: [
      stop(
        'The Green Dragon',
        'pint-glass',
        565,
        405,
        '7 min on foot',
        'The little door on the left leads to the snug.',
        [
          [355, 318],
          [460, 352],
        ]
      ),
      stop(
        'Party Field',
        'tree',
        161,
        229,
        '5 min on foot',
        'A level patch of grass under an exceptionally well-used tree.',
        [[253, 269]]
      ),
      stop(
        'Old Mill',
        'bread',
        476,
        117,
        '6 min on foot',
        'Flour for most of the Hill comes from this mill.',
        [
          [297, 182],
          [411, 158],
        ]
      ),
      stop(
        'Kitchen Garden',
        'plant',
        306,
        442,
        'South beds',
        'The late mushrooms grow in the shade of the beans.',
        [],
        1.4
      ),
      stop(
        'Ivy Bush',
        'bowl-steam',
        210,
        324,
        'Bywater Road',
        'Give the regulars five minutes and they’ll tell you why you’re here.',
        [],
        1.95
      ),
    ],
  },
  tatooine: {
    home: [368, 281],
    color: '#97512b',
    meters: 3,
    labels: [
      ['Jundland Wastes', 606, 161, 'area', 47, 1],
      ['South Flats', 377, 429, 'minor', 0, 1.32],
    ],
    transport: 'jeep',
    layer: 'Speeder routes',
    points: [
      stop(
        'Anchorhead Market',
        'basket',
        77,
        192,
        '5 min by speeder',
        'A covered row of stalls selling parts and sun wraps.',
        [
          [253, 244],
          [167, 219],
        ]
      ),
      stop(
        'Vaporator Field',
        'drop',
        355,
        105,
        '4 min on foot',
        'Watch the morning condensation drain into the tanks.',
        [[334, 188]]
      ),
      stop(
        'Repair Outpost',
        'jeep',
        584,
        426,
        '3 min by speeder',
        'The mechanic accepts a few currencies and most working power cells.',
        [
          [454, 368],
          [488, 420],
        ]
      ),
      stop(
        'Droid Shed',
        'buildings',
        96,
        371,
        'West farm',
        'An oil bath for droids only.',
        [],
        1.4
      ),
      stop(
        'Sunset Ridge',
        'sun',
        470,
        232,
        'Eastern bluff',
        'Face west to see both discs touch the horizon.',
        [],
        1.95
      ),
    ],
  },
  'hill-valley': {
    straightRoutes: true,
    home: [306, 272],
    color: '#805032',
    meters: 1.6,
    labels: [
      ['Hill Valley', 358, 108, 'area', 0, 1],
      ['Main Street', 460, 247, 'road', -90, 1.32],
    ],
    points: [
      stop(
        'Clock Tower',
        'clock',
        615,
        241,
        '6 min on foot',
        'The clock stopped at 10:04. The rest of town carried on.',
        [
          [358, 383],
          [467, 383],
          [467, 241],
        ]
      ),
      stop(
        'Lou’s Café',
        'coffee',
        120,
        164,
        '4 min on foot',
        'Ask for coffee and specify the decade.',
        [
          [303, 148],
          [151, 148],
        ]
      ),
      stop(
        'High School',
        'books',
        244,
        426,
        '5 min on foot',
        'The gym doubles as a dance hall in November.',
        [
          [297, 377],
          [179, 377],
        ]
      ),
      stop(
        'Record Store',
        'vinyl-record',
        414,
        198,
        'Town centre',
        'The man behind the counter hasn’t heard this guitar solo yet.',
        [],
        1.4
      ),
      stop(
        'Phone Booth',
        'envelope',
        522,
        358,
        'Courthouse Square',
        'The directory has one conspicuously torn page.',
        [],
        1.95
      ),
    ],
  },
  winnetka: {
    straightRoutes: true,
    home: [361, 222],
    color: '#963d32',
    meters: 1.45,
    labels: [
      ['Winnetka', 383, 124, 'area', 0, 1],
      ['Lincoln Avenue', 340, 349, 'road', 0, 1.32],
    ],
    points: [
      stop(
        'Village Church',
        'buildings',
        80,
        244,
        '6 min on foot',
        'The choir rehearses carols in the early evening.',
        [
          [371, 349],
          [173, 349],
          [170, 275],
        ]
      ),
      stop(
        'Neighbourhood Rink',
        'snowflake',
        640,
        429,
        '7 min on foot',
        'The baseball diamond gets a winter job.',
        [
          [371, 346],
          [538, 346],
        ]
      ),
      stop(
        'Pizza Delivery',
        'fork-knife',
        241,
        411,
        '5 min on foot',
        'Cheese is first on the menu for good reason.',
        [
          [365, 343],
          [253, 349],
        ]
      ),
      stop(
        'Tree House',
        'tree',
        324,
        158,
        'Back garden',
        'Entry by ladder. The zip line has been retired.',
        [],
        1.4
      ),
      stop(
        'Murphy House',
        'house',
        473,
        210,
        'Across the fence',
        'Someone here can lend you a shovel.',
        [],
        1.95
      ),
    ],
  },
  miller: {
    home: [352, 278],
    color: '#385771',
    meters: 0.62,
    labels: [
      ['Miller’s Planet', 176, 386, 'water', 0, 1],
      ['Wave Front', 562, 111, 'minor', 41, 1.32],
    ],
    transport: 'boat',
    layer: 'Recovery routes',
    points: [
      stop(
        'Survey Skiff',
        'boat',
        222,
        188,
        '2 min by boat',
        'The crew takes depth readings from the small grey launch.'
      ),
      stop(
        'Black Box Buoy',
        'radio',
        445,
        176,
        '3 min by boat',
        'A beacon is still broadcasting its first few minutes of data.'
      ),
      stop(
        'Recovery Launch',
        'lifebuoy',
        454,
        374,
        '2 min by boat',
        'The rescue pilot keeps the engines warm.'
      ),
      stop(
        'Tide Gauge',
        'waves',
        266,
        352,
        'Southern buoy',
        'Watch the orange marker and the horizon together.',
        [],
        1.4
      ),
      stop(
        'Cargo Ramp',
        'suitcase',
        340,
        315,
        'Aft hatch',
        'Clip your case to the rail before the water rises.',
        [],
        1.95
      ),
    ],
  },
  nublar: {
    home: [352, 250],
    color: '#31644d',
    meters: 3.4,
    labels: [
      ['Isla Nublar', 417, 96, 'area', 0, 1],
      ['East Dock Road', 559, 260, 'road', 5, 1.32],
    ],
    transport: 'jeep',
    layer: 'Park tours',
    points: [
      stop(
        'Visitor Centre',
        'columns',
        105,
        80,
        '5 min by jeep',
        'The fossil display is the only exhibit with a perfect safety record.',
        [
          [300, 158],
          [216, 222],
          [127, 167],
        ]
      ),
      stop(
        'East Dock',
        'boat',
        707,
        281,
        '8 min by jeep',
        'The supply boat runs before the afternoon storms.',
        [
          [433, 272],
          [485, 238],
          [612, 263],
        ]
      ),
      stop(
        'Ranger Station',
        'radio',
        151,
        414,
        '6 min by jeep',
        'Collect binoculars and a charged radio before heading out.',
        [
          [263, 337],
          [182, 343],
        ]
      ),
      stop(
        'Feeding Station',
        'leaf',
        553,
        250,
        'East paddock',
        'Look up for the highest branches moving.',
        [],
        1.4
      ),
      stop(
        'Lagoon Hide',
        'binoculars',
        287,
        232,
        'West bank',
        'A covered bench faces the drinking spot.',
        [],
        1.95
      ),
    ],
  },
  overlook: {
    home: [380, 238],
    color: '#794335',
    meters: 1.3,
    labels: [
      ['Rocky Mountains', 343, 83, 'area', -6, 1],
      ['South Drive', 417, 414, 'road', 12, 1.32],
    ],
    points: [
      stop(
        'Hedge Maze',
        'plant',
        652,
        284,
        '5 min on foot',
        'The entrance and exit are technically the same opening.',
        [
          [395, 337],
          [578, 349],
        ]
      ),
      stop(
        'Snowcat Garage',
        'jeep',
        102,
        334,
        '6 min on foot',
        'Winter transport is parked beneath the long roof.',
        [
          [266, 281],
          [164, 275],
        ]
      ),
      stop(
        'Kitchen Entrance',
        'fork-knife',
        198,
        207,
        '3 min on foot',
        'Dick’s pantry occupies most of the west wing.',
        [[278, 260]]
      ),
      stop(
        'Gold Room',
        'music-notes',
        497,
        244,
        'East wing',
        'The ballroom calendar ends in 1921.',
        [],
        1.4
      ),
      stop(
        'Caretaker’s Flat',
        'key',
        293,
        297,
        'Ground floor',
        'A small service door leads into the family quarters.',
        [],
        1.95
      ),
    ],
  },
  dreamhouse: {
    home: [386, 201],
    color: '#a43969',
    meters: 1.2,
    labels: [
      ['Barbie Land', 358, 377, 'area', 0, 1],
      ['Dreamhouse Row', 516, 263, 'road', -90, 1.32],
    ],
    points: [
      stop(
        'Beach',
        'sun',
        71,
        309,
        '6 min on foot',
        'Ken is usually on duty regardless of the weather.',
        [
          [297, 269],
          [117, 312],
        ]
      ),
      stop(
        'President’s House',
        'flag',
        652,
        176,
        '4 min on foot',
        'Appointments pause during dance breaks.',
        [
          [522, 108],
          [618, 108],
        ]
      ),
      stop(
        'Disco Patio',
        'music-notes',
        272,
        420,
        '5 min on foot',
        'An excellent place to learn the choreography before tonight.',
        [
          [343, 340],
          [303, 365],
        ]
      ),
      stop(
        'Slide Landing',
        'waves',
        395,
        284,
        'Pool deck',
        'A spiral connects the bedroom to the pool.',
        [],
        1.4
      ),
      stop(
        'Convertible Bay',
        'jeep',
        256,
        173,
        'West driveway',
        'You’ll recognise the colour.',
        [],
        1.95
      ),
    ],
  },
  zubrowka: {
    home: [365, 182],
    color: '#87405e',
    meters: 2.6,
    labels: [
      ['Nebelsbad', 553, 436, 'area', -25, 1],
      ['Alpine Forest', 541, 266, 'minor', -20, 1.32],
    ],
    transport: 'tram',
    layer: 'Local routes',
    points: [
      stop(
        'Funicular Station',
        'tram',
        408,
        436,
        '6 min by tram',
        'The car descends directly to the old town.',
        [
          [368, 269],
          [389, 358],
        ]
      ),
      stop(
        'Thermal Baths',
        'bathtub',
        142,
        111,
        '7 min on foot',
        'The spring stays hot even when the courtyard freezes.',
        [
          [247, 176],
          [195, 136],
        ]
      ),
      stop(
        'Mendl’s',
        'bread',
        584,
        423,
        '9 min by tram',
        'Follow the little pink boxes uphill in reverse.',
        [
          [368, 272],
          [402, 439],
          [510, 454],
        ]
      ),
      stop(
        'Ski Terrace',
        'snowflake',
        451,
        102,
        'North wing',
        'Blankets are folded beside the brass telescope.',
        [],
        1.4
      ),
      stop(
        'Porter’s Lodge',
        'suitcase',
        244,
        213,
        'West entrance',
        'Leave your trunk with the lobby boy.',
        [],
        1.95
      ),
    ],
  },
  kalokairi: {
    home: [321, 235],
    color: '#286477',
    meters: 1.65,
    labels: [
      ['Aegean Sea', 624, 399, 'water', -24, 1],
      ['Olive Grove', 210, 173, 'minor', -26, 1.32],
    ],
    points: [
      stop(
        'Chapel on the Rocks',
        'buildings',
        609,
        80,
        '9 min on foot',
        'There are rather more steps than it looks from here.',
        [
          [343, 164],
          [454, 114],
          [531, 139],
        ]
      ),
      stop(
        'Hidden Cove',
        'waves',
        358,
        442,
        '5 min on foot',
        'A little crescent of sand below the olive trees.',
        [
          [266, 346],
          [331, 399],
        ]
      ),
      stop(
        'Village Taverna',
        'fork-knife',
        83,
        176,
        '6 min on foot',
        'The tables migrate into the square after sunset.',
        [
          [247, 188],
          [158, 229],
        ]
      ),
      stop(
        'Goat Path',
        'footprints',
        417,
        331,
        'South ridge',
        'A shortcut if the goats let you through.',
        [],
        1.4
      ),
      stop(
        'Bakery',
        'bread',
        148,
        309,
        'Lower village',
        'Follow the smell of sesame rings.',
        [],
        1.95
      ),
    ],
  },
  paradise: {
    home: [340, 238],
    color: '#726025',
    meters: 1.8,
    labels: [
      ['Paradise Falls', 565, 324, 'water', -62, 1],
      ['High Plateau', 241, 130, 'area', 10, 1.32],
    ],
    points: [
      stop(
        'Explorer Camp',
        'tent',
        114,
        188,
        '6 min on foot',
        'Collect a badge for helping out at camp.',
        [
          [253, 281],
          [167, 241],
        ]
      ),
      stop(
        'Falls Lookout',
        'binoculars',
        485,
        232,
        '4 min on foot',
        'A railing marks the best spot to catch the morning rainbow.',
        [
          [402, 290],
          [460, 284],
        ]
      ),
      stop(
        'Bird Trail',
        'bird',
        306,
        62,
        '5 min on foot',
        'Look for very large, very colourful feathers.',
        [
          [235, 158],
          [256, 87],
        ]
      ),
      stop(
        'Porch Anchor',
        'anchor',
        386,
        303,
        'South clearing',
        'A rock that has held more than its weight.',
        [],
        1.4
      ),
      stop(
        'Balloon Cache',
        'cloud',
        204,
        250,
        'Camp path',
        'Carl keeps spare string in a weatherproof tin.',
        [],
        1.95
      ),
    ],
  },
  swamp: {
    home: [358, 235],
    color: '#3e6435',
    meters: 1.6,
    labels: [
      ['Duloc Woods', 312, 93, 'area', 0, 1],
      ['Swamp Creek', 151, 340, 'water', 32, 1.32],
    ],
    points: [
      stop(
        'Donkey’s Shortcut',
        'horse',
        559,
        151,
        '5 min on foot',
        'The quick route takes longer if he tells you about it.',
        [
          [439, 201],
          [500, 188],
        ]
      ),
      stop(
        'Onion Patch',
        'plant',
        572,
        411,
        '7 min on foot',
        'Rows of onions behind the little wooden fence.',
        [
          [408, 331],
          [488, 426],
        ]
      ),
      stop(
        'Warning Sign',
        'signpost',
        222,
        266,
        '4 min on foot',
        'The sign has been surprisingly good for business.',
        [[315, 297]]
      ),
      stop(
        'Mud Spa',
        'bathtub',
        386,
        337,
        'South bank',
        'The warm patch is just beyond the reeds.',
        [],
        1.4
      ),
      stop(
        'Frog Pond',
        'drop',
        275,
        185,
        'Behind the stump',
        'Listen for the evening chorus.',
        [],
        1.95
      ),
    ],
  },
  ladakh: {
    home: [358, 229],
    color: '#286684',
    meters: 2.3,
    labels: [
      ['Pangong Tso', 633, 275, 'water', -70, 1],
      ['Pass Road', 284, 399, 'road', 24, 1.32],
    ],
    points: [
      stop(
        'Shore Path',
        'waves',
        482,
        346,
        '5 min on foot',
        'A flat stretch for a gentle first walk at altitude.',
        [
          [411, 290],
          [467, 290],
        ]
      ),
      stop(
        'Village Workshop',
        'buildings',
        226,
        111,
        '6 min on foot',
        'Broken radios come here to start a second career.',
        [
          [269, 226],
          [241, 182],
        ]
      ),
      stop(
        'Tea Stop',
        'coffee',
        293,
        361,
        '4 min on foot',
        'The first kettle goes on when the sun clears the ridge.',
        [[358, 306]]
      ),
      stop(
        'Solar Heater',
        'sun',
        423,
        182,
        'School roof',
        'Copper pipes warm water for the evening wash.',
        [],
        1.4
      ),
      stop(
        'Stone Jetty',
        'boat',
        510,
        74,
        'North shore',
        'The morning water is especially still here.',
        [],
        1.95
      ),
    ],
  },
  howl: {
    home: [371, 222],
    color: '#735261',
    meters: 2.5,
    labels: [
      ['The Wastes', 534, 386, 'area', 0, 1],
      ['Star Lake', 105, 185, 'water', 0, 1.32],
    ],
    points: [
      stop(
        'Flower Meadow',
        'flower',
        575,
        281,
        '5 min on foot',
        'Wildflowers bloom behind the moving tracks.',
        [[454, 284]]
      ),
      stop(
        'Lakeside Path',
        'waves',
        192,
        300,
        '6 min on foot',
        'A quiet bank for waiting on a late castle.',
        [[284, 318]]
      ),
      stop(
        'Meadow Gate',
        'door',
        630,
        99,
        '8 min on foot',
        'Stand by the stone posts and listen for the boilers.',
        [
          [485, 201],
          [547, 127],
        ]
      ),
      stop(
        'Calcifer’s Vent',
        'fire',
        337,
        151,
        'Boiler deck',
        'Breakfast smoke escapes here.',
        [],
        1.4
      ),
      stop(
        'Footprint Pool',
        'drop',
        287,
        306,
        'Rear left leg',
        'Yesterday’s footprint becomes today’s pond.',
        [],
        1.95
      ),
    ],
  },
  schrute: {
    home: [349, 226],
    color: '#803150',
    meters: 1.36,
    labels: [
      ['Schrute Farms', 451, 49, 'area', 0, 1],
      ['North Field', 207, 436, 'minor', 0, 1.32],
    ],
    points: [
      stop(
        'Beet Maze',
        'plant',
        164,
        235,
        '5 min on foot',
        'The farm record for finding the exit belongs to Mose.',
        [
          [266, 213],
          [263, 284],
        ]
      ),
      stop(
        'Fishing Pond',
        'fish',
        547,
        303,
        '5 min on foot',
        'A single wooden chair marks the designated fishing area.',
        [
          [436, 247],
          [451, 303],
        ]
      ),
      stop(
        'Tool Shed',
        'buildings',
        655,
        395,
        '7 min on foot',
        'Every shovel has a number and a sign-out sheet.',
        [
          [451, 278],
          [467, 426],
        ]
      ),
      stop(
        'Red Barn',
        'house',
        426,
        145,
        'North yard',
        'Reception, weddings and the annual weighing of the beets.',
        [],
        1.4
      ),
      stop(
        'Pump House',
        'drop',
        278,
        318,
        'South beds',
        'The sprinkler test begins well before breakfast.',
        [],
        1.95
      ),
    ],
  },
  hawkins: {
    home: [374, 300],
    color: '#893835',
    meters: 2.9,
    labels: [
      ['Mirkwood', 173, 263, 'area', -30, 1],
      ['Hawkins', 593, 411, 'area', 0, 1.32],
    ],
    transport: 'bicycle',
    layer: 'Bike routes',
    points: [
      stop(
        'Hawkins Lab',
        'flask',
        399,
        74,
        '7 min by bike',
        'Look through the fence from the public road.',
        [
          [442, 263],
          [467, 185],
          [445, 133],
        ]
      ),
      stop(
        'Melvald’s',
        'storefront',
        680,
        355,
        '6 min by bike',
        'Ask for Joyce at the till. The bulb aisle is on the left.',
        [
          [457, 287],
          [473, 269],
          [609, 269],
          [609, 346],
        ]
      ),
      stop(
        'Castle Byers',
        'tent',
        179,
        358,
        '5 min by bike',
        'A low fort of branches at the edge of the woods.',
        [
          [309, 327],
          [281, 395],
        ]
      ),
      stop(
        'Bike Trail',
        'bicycle',
        297,
        229,
        'Forest edge',
        'Follow the tyre marks back to the main road.',
        [],
        1.4
      ),
      stop(
        'Arcade',
        'game-controller',
        575,
        173,
        'Main Street',
        'Loose change and high scores are taken very seriously.',
        [],
        1.95
      ),
    ],
  },
  winterfell: {
    home: [380, 185],
    color: '#475367',
    meters: 1.55,
    labels: [
      ['The North', 130, 120, 'area', 0, 1],
      ['Winter Town', 454, 445, 'minor', 0, 1.32],
    ],
    points: [
      stop(
        'Godswood',
        'tree',
        266,
        179,
        '4 min on foot',
        'The red leaves mark the heart tree and a quiet pool.',
        [
          [352, 222],
          [287, 229],
        ]
      ),
      stop(
        'Market Square',
        'basket',
        399,
        402,
        '6 min on foot',
        'The south gate opens onto bread stalls and wool traders.',
        [
          [374, 290],
          [374, 349],
        ]
      ),
      stop(
        'East Watchtower',
        'flag',
        513,
        139,
        '4 min on foot',
        'The wall walk has the clearest view of the kingsroad.',
        [
          [429, 111],
          [451, 105],
        ]
      ),
      stop(
        'Broken Tower',
        'stairs',
        309,
        68,
        'Inner wall',
        'The tower is best admired from the ground.',
        [],
        1.4
      ),
      stop(
        'Kennels',
        'house',
        192,
        321,
        'Outside the gate',
        'The kennel master knows which dogs welcome visitors.',
        [],
        1.95
      ),
    ],
  },
  baker: {
    straightRoutes: true,
    home: [334, 260],
    color: '#5a4436',
    meters: 2.25,
    labels: [
      ['Marylebone', 402, 402, 'area', 0, 1],
      ['Baker Street', 216, 201, 'road', -90, 1.32],
    ],
    points: [
      stop(
        'Regent’s Park',
        'tree',
        111,
        176,
        '8 min on foot',
        'A good place to leave the city behind for half an hour.',
        [
          [327, 297],
          [222, 297],
          [222, 185],
        ]
      ),
      stop(
        'Marylebone Station',
        'train',
        649,
        263,
        '7 min on foot',
        'The first train often features in somebody’s alibi.',
        [
          [321, 303],
          [624, 303],
        ]
      ),
      stop(
        'Speedy’s Café',
        'coffee',
        219,
        331,
        '2 min on foot',
        'Mrs Hudson recommends the tea and a bacon roll.',
        [
          [331, 300],
          [219, 300],
        ]
      ),
      stop(
        'Chemist',
        'flask',
        497,
        188,
        'East terrace',
        'The staff are familiar with unusual orders.',
        [],
        1.4
      ),
      stop(
        'Cab Rank',
        'jeep',
        235,
        130,
        'Park entrance',
        'A reliable place to start a chase.',
        [],
        1.95
      ),
    ],
  },
  rosebud: {
    straightRoutes: true,
    home: [343, 195],
    color: '#82423b',
    meters: 1.6,
    labels: [
      ['Schitt’s Creek', 238, 90, 'area', -9, 1],
      ['Main Street', 408, 361, 'road', 0, 1.32],
    ],
    points: [
      stop(
        'Café Tropical',
        'coffee',
        624,
        297,
        '5 min on foot',
        'Ask Twyla about the soup before you ask about the smoothies.',
        [
          [278, 290],
          [284, 343],
          [618, 343],
        ]
      ),
      stop(
        'Rose Apothecary',
        'storefront',
        609,
        145,
        '6 min on foot',
        'David can explain the difference between two identical-looking creams.',
        [
          [454, 318],
          [494, 287],
          [500, 151],
        ]
      ),
      stop(
        'Creek Walk',
        'tree',
        164,
        139,
        '4 min on foot',
        'A quiet shortcut along the edge of the lawn.',
        [
          [235, 278],
          [173, 244],
        ]
      ),
      stop(
        'Reception',
        'key',
        269,
        253,
        'Motel forecourt',
        'Stevie keeps the keys behind the desk.',
        [],
        1.4
      ),
      stop(
        'Town Hall',
        'buildings',
        315,
        460,
        'South road',
        'The noticeboard has the latest rehearsal schedule.',
        [],
        1.95
      ),
    ],
  },
  pasadena: {
    straightRoutes: true,
    home: [346, 241],
    color: '#465277',
    meters: 2.1,
    labels: [
      ['Pasadena', 315, 371, 'area', 0, 1],
      ['Los Robles', 451, 170, 'road', -90, 1.32],
    ],
    points: [
      stop(
        'Comic Book Store',
        'books',
        188,
        142,
        '6 min on foot',
        'Stuart bags new issues on Wednesday.',
        [
          [343, 275],
          [210, 275],
          [210, 151],
        ]
      ),
      stop(
        'Physics Building',
        'flask',
        615,
        161,
        '8 min on foot',
        'Leave a little extra time to find the correct whiteboard.',
        [
          [451, 269],
          [457, 154],
        ]
      ),
      stop(
        'Cheesecake Factory',
        'fork-knife',
        198,
        436,
        '7 min on foot',
        'The dinner order is already known to the staff.',
        [
          [343, 278],
          [213, 278],
          [210, 392],
        ]
      ),
      stop(
        'Laundry Room',
        'coat-hanger',
        303,
        315,
        'Ground floor',
        'Saturday night slots are assigned in advance.',
        [],
        1.4
      ),
      stop(
        'Takeout Counter',
        'bowl-steam',
        516,
        312,
        'East block',
        'Dumplings are sold in divisibility-friendly quantities.',
        [],
        1.95
      ),
    ],
  },
  albuquerque: {
    straightRoutes: true,
    home: [355, 238],
    color: '#9e542c',
    meters: 1.25,
    labels: [
      ['Sandia Foothills', 689, 312, 'area', -75, 1],
      ['West Mesa', 287, 426, 'minor', 0, 1.32],
    ],
    points: [
      stop(
        'Car Wash',
        'drop',
        111,
        142,
        '5 min on foot',
        'An exterior wash is included with the stay.',
        [
          [327, 327],
          [111, 327],
        ]
      ),
      stop(
        'Neighbourhood Pizza',
        'fork-knife',
        581,
        380,
        '5 min on foot',
        'Ask them to cut it before delivery.',
        [
          [343, 324],
          [497, 324],
          [497, 374],
        ]
      ),
      stop(
        'Arroyo Trail',
        'footprints',
        646,
        195,
        '7 min on foot',
        'A short trail from the end of the street to the dry wash.',
        [
          [346, 331],
          [630, 331],
        ]
      ),
      stop(
        'Backyard Pool',
        'waves',
        358,
        179,
        'Behind the house',
        'The water is usually warmest late in the day.',
        [],
        1.4
      ),
      stop(
        'Garage',
        'jeep',
        386,
        290,
        'Driveway',
        'The lower hook by the door holds a spare key.',
        [],
        1.95
      ),
    ],
  },
  maclarens: {
    straightRoutes: true,
    home: [374, 260],
    color: '#66372a',
    meters: 1.9,
    labels: [
      ['Upper West Side', 361, 374, 'area', 0, 1],
      ['Broadway', 550, 297, 'road', -90, 1.32],
    ],
    points: [
      stop(
        'MacLaren’s Pub',
        'pint-glass',
        167,
        297,
        '2 min on foot',
        'The red booth is on the left as you go downstairs.',
        [[161, 263]]
      ),
      stop(
        'Park Entrance',
        'tree',
        643,
        266,
        '6 min on foot',
        'An excellent shortcut for anyone running late to a date.',
        [
          [389, 192],
          [559, 192],
        ]
      ),
      stop(
        'Horn Bistro',
        'music-notes',
        210,
        114,
        '5 min on foot',
        'There’s an empty hook above the fireplace.',
        [
          [161, 266],
          [161, 164],
        ]
      ),
      stop(
        'Rooftop',
        'stairs',
        361,
        179,
        'Sixth floor',
        'City lights and a surprisingly good view of the weather.',
        [],
        1.4
      ),
      stop(
        'Taxi Stand',
        'jeep',
        550,
        377,
        'End of the block',
        'Look for the cab with a homemade mixtape.',
        [],
        1.95
      ),
    ],
  },
  bikini: {
    home: [368, 247],
    color: '#227186',
    meters: 1.4,
    labels: [
      ['Bikini Bottom', 327, 77, 'water', 0, 1],
      ['Conch Street', 358, 352, 'road', 0, 1.32],
    ],
    points: [
      stop(
        'Stone Head',
        'music-notes',
        241,
        210,
        '2 min on foot',
        'Clarinet practice is clearly audible from the pavement.',
        [
          [365, 346],
          [241, 346],
        ]
      ),
      stop(
        'Patrick’s Rock',
        'house',
        463,
        232,
        '2 min on foot',
        'Knock gently. The entire roof opens.',
        [
          [361, 349],
          [479, 349],
        ]
      ),
      stop(
        'Krusty Krab',
        'fork-knife',
        599,
        429,
        '6 min on foot',
        'Follow the breakfast crowd towards the grill.',
        [
          [368, 355],
          [541, 355],
        ]
      ),
      stop(
        'Bubble Stand',
        'sparkle',
        300,
        290,
        'Front walk',
        'A small donation covers the cost of the soap.',
        [],
        1.4
      ),
      stop(
        'Jellyfish Trail',
        'waves',
        565,
        158,
        'East reef',
        'Watch the currents before heading to the fields.',
        [],
        1.95
      ),
    ],
  },
  taormina: {
    home: [377, 226],
    color: '#706130',
    meters: 1.25,
    labels: [
      ['Ionian Sea', 621, 371, 'water', -58, 1],
      ['Old Town', 124, 192, 'area', -26, 1.32],
    ],
    points: [
      stop(
        'Pool Terrace',
        'waves',
        389,
        337,
        '2 min on foot',
        'The quiet end is beneath the striped umbrellas.',
        [[358, 297]]
      ),
      stop(
        'Corso Umberto',
        'storefront',
        105,
        222,
        '7 min on foot',
        'Stop for granita along the old shopping street.',
        [
          [266, 222],
          [207, 195],
          [139, 250],
        ]
      ),
      stop(
        'Hotel Launch',
        'boat',
        624,
        263,
        '6 min on foot',
        'A path winds down the rock to the launch.',
        [
          [463, 195],
          [525, 148],
          [572, 192],
        ]
      ),
      stop(
        'Cloister',
        'columns',
        293,
        170,
        'Inner court',
        'A shaded cloister leads to reception.',
        [],
        1.4
      ),
      stop(
        'Piano Bar',
        'piano-keys',
        436,
        148,
        'Upper terrace',
        'Ask the pianist for a favourite song after dinner.',
        [],
        1.95
      ),
    ],
  },
  pompeii: {
    straightRoutes: true,
    home: [377, 256],
    color: '#933e28',
    meters: 2.15,
    labels: [
      ['Pompeii', 309, 114, 'area', 0, 1],
      ['Via dell’Abbondanza', 423, 343, 'road', -5, 1.32],
    ],
    points: [
      stop(
        'Forum',
        'columns',
        56,
        260,
        '8 min on foot',
        'The bakers, cloth merchants and money changers set up early.',
        [
          [374, 297],
          [90, 312],
        ]
      ),
      stop(
        'Amphitheatre',
        'mask-happy',
        692,
        207,
        '9 min on foot',
        'The arched gates lead up to the stone seating.',
        [
          [485, 247],
          [612, 241],
        ]
      ),
      stop(
        'Garden Quarter',
        'plant',
        547,
        426,
        '5 min on foot',
        'Market gardeners sell herbs near the southern wall.',
        [
          [442, 303],
          [510, 300],
        ]
      ),
      stop(
        'Street Bakery',
        'bread',
        340,
        185,
        'Across the street',
        'Look for the round mouth of the oven.',
        [],
        1.4
      ),
      stop(
        'Public Fountain',
        'drop',
        457,
        300,
        'Street corner',
        'Water flows through a carved stone face.',
        [],
        1.95
      ),
    ],
  },
  babylon: {
    straightRoutes: true,
    home: [392, 256],
    color: '#376254',
    meters: 1.55,
    labels: [
      ['Euphrates', 87, 318, 'water', 67, 1],
      ['Processional Way', 596, 272, 'road', -90, 1.32],
    ],
    points: [
      stop(
        'River Landing',
        'boat',
        130,
        247,
        '7 min on foot',
        'The first grain barges tie up shortly after sunrise.',
        [
          [256, 256],
          [247, 182],
          [148, 173],
        ]
      ),
      stop(
        'Blue Gate',
        'columns',
        408,
        56,
        '5 min on foot',
        'The glazed bricks shine in the early light.',
        [
          [399, 145],
          [423, 145],
        ]
      ),
      stop(
        'Market Court',
        'basket',
        646,
        377,
        '8 min on foot',
        'Look for dates packed in narrow woven baskets.',
        [
          [389, 429],
          [596, 429],
        ]
      ),
      stop(
        'Water Lift',
        'drop',
        253,
        312,
        'West garden',
        'Jars fill a channel that feeds the upper beds.',
        [],
        1.4
      ),
      stop(
        'Fig Orchard',
        'plant',
        467,
        201,
        'East terrace',
        'Fruit is sweetest on the sunny side.',
        [],
        1.95
      ),
    ],
  },
  troy: {
    home: [355, 235],
    color: '#8d482e',
    meters: 1.05,
    labels: [
      ['Scamander Plain', 340, 111, 'area', 0, 1],
      ['Aegean Sea', 386, 448, 'water', 0, 1.32],
    ],
    points: [
      stop(
        'City Gate',
        'columns',
        599,
        238,
        '4 min on foot',
        'The final stretch of the property’s delivery route.',
        [[473, 238]]
      ),
      stop(
        'Empty Camp',
        'tent',
        111,
        182,
        '6 min on foot',
        'A remarkable number of abandoned cooking pots remain.',
        [
          [241, 235],
          [164, 198],
        ]
      ),
      stop(
        'Anchorage',
        'sailboat',
        327,
        436,
        '5 min on foot',
        'The oars are stacked and the sails furled.',
        [
          [361, 324],
          [297, 358],
        ]
      ),
      stop(
        'Inspection Post',
        'flag',
        494,
        201,
        'Approach road',
        'Please remain very still while passing this point.',
        [],
        1.4
      ),
      stop(
        'Rope Ladder',
        'stairs',
        324,
        263,
        'Under the horse',
        'The last person aboard pulls it up.',
        [],
        1.95
      ),
    ],
  },
  saturn: {
    home: [374, 247],
    color: '#675179',
    meters: 0.95,
    labels: [
      ['Cassini Division', 185, 130, 'area', 0, 1],
      ['Outer Rim', 358, 417, 'minor', 0, 1.32],
    ],
    transport: 'tram',
    layer: 'Lift routes',
    points: [
      stop(
        'Shuttle Dock',
        'rocket-launch',
        185,
        247,
        '3 min by lift',
        'The arrival terminal occupies the left end of the spoke.'
      ),
      stop(
        'Solar Array',
        'sun',
        606,
        235,
        '4 min by lift',
        'A shielded gallery looks over the long power collectors.',
        [[522, 247]]
      ),
      stop(
        'Observation Deck',
        'telescope',
        374,
        65,
        '3 min by lift',
        'Catch the ring shadows before the orbital sunrise.'
      ),
      stop(
        'Garden Lounge',
        'plant',
        377,
        346,
        'Lower spoke',
        'The citrus trees grow towards an artificial sun.',
        [],
        1.4
      ),
      stop(
        'Transfer Lock',
        'door',
        482,
        250,
        'East spoke',
        'A marked line shows where spin gravity changes.',
        [],
        1.95
      ),
    ],
  },
  'last-light': {
    home: [380, 256],
    color: '#896343',
    meters: 1.7,
    labels: [
      ['Last Light', 275, 392, 'area', 0, 1],
      ['The Rift', 556, 260, 'minor', -67, 1.32],
    ],
    transport: 'jeep',
    layer: 'Rover routes',
    points: [
      stop(
        'Final Observatory',
        'telescope',
        65,
        247,
        '6 min by rover',
        'The old telescope tracks a sky most visitors have only read about.',
        [
          [284, 253],
          [238, 207],
          [151, 207],
        ]
      ),
      stop(
        'Beacon Station',
        'radio',
        349,
        77,
        '4 min by rover',
        'The signal repeats a little greeting in every recorded language.',
        [
          [297, 216],
          [334, 148],
        ]
      ),
      stop(
        'Twilight Lookout',
        'moon',
        423,
        408,
        '4 min by rover',
        'The horizon still holds a thin red glow.',
        [
          [343, 324],
          [389, 346],
        ]
      ),
      stop(
        'North Lantern',
        'lamp',
        457,
        145,
        'Upper path',
        'Arthur leaves the light on in case of late arrivals.',
        [],
        1.4
      ),
      stop(
        'Return Dock',
        'rocket-launch',
        241,
        210,
        'West path',
        'Your portal opens on the sheltered side of the ridge.',
        [],
        1.95
      ),
    ],
  },
  nevermore: {
    home: [352, 179],
    color: '#654080',
    meters: 1.13,
    labels: [
      ['Lake Raven', 65, 241, 'water', -78, 1],
      ['Nevermore Grounds', 386, 436, 'area', 0, 1.32],
    ],
    points: [
      stop(
        'Boat House',
        'boat',
        105,
        331,
        '5 min on foot',
        'The Poe Cup boats are kept beyond the last plank of the dock.',
        [
          [263, 185],
          [226, 315],
          [161, 324],
        ]
      ),
      stop(
        'Fencing Hall',
        'flag',
        615,
        309,
        '4 min on foot',
        'The equipment room faces the running track. Masks are compulsory. Opinions are plentiful.',
        [
          [454, 185],
          [485, 334],
          [565, 321],
        ]
      ),
      stop(
        'Nightshade Library',
        'books',
        485,
        77,
        '3 min on foot',
        'The little stone staircase gets you there in daylight. After dark, bring someone who knows the snaps.',
        [
          [429, 154],
          [439, 105],
        ]
      ),
      stop(
        'The Quad',
        'tree',
        358,
        281,
        'Campus lawn',
        'Lunch tables occupy the four corners, arranged with astonishing political precision.',
        [],
        1.4
      ),
      stop(
        'Poe Statue',
        'pen',
        238,
        250,
        'West cloister',
        'A very serious stone writer watches the doors of the west wing.',
        [],
        1.95
      ),
    ],
  },
  belair: {
    home: [365, 256],
    color: '#386743',
    meters: 0.78,
    labels: [
      ['Bel-Air', 210, 99, 'area', -18, 1],
      ['West Gate', 130, 380, 'road', 15, 1.32],
    ],
    points: [
      stop(
        'Tennis Court',
        'flag',
        467,
        124,
        '2 min on foot',
        'Two rackets and a basket of balls live in the little shed by the net.',
        [
          [414, 210],
          [454, 179],
        ]
      ),
      stop(
        'The Taxi Turn',
        'jeep',
        161,
        340,
        '3 min on foot',
        'Drivers unfamiliar with the hill usually get this far. Geoffrey knows the rest.',
        [
          [399, 340],
          [386, 476],
          [176, 457],
        ]
      ),
      stop(
        'Pool Terrace',
        'waves',
        365,
        185,
        '1 min on foot',
        'The garden doors open onto a quiet patio. The basketball has its own towel.',
        [
          [312, 256],
          [306, 192],
        ]
      ),
      stop(
        'Rose Garden',
        'flower',
        290,
        365,
        'South lawn',
        'Vivian cuts the roses just before the afternoon heat.',
        [],
        1.4
      ),
      stop(
        'Front Steps',
        'house',
        395,
        312,
        'Main drive',
        'Look for the columns. A suit of luggage may be waiting in their shade.',
        [],
        1.95
      ),
    ],
  },
  paris: {
    straightRoutes: true,
    home: [327, 263],
    color: '#ab532d',
    meters: 0.55,
    labels: [
      ['Montmartre', 182, 102, 'area', 28, 1],
      ['Rue Des Trois Frères', 145, 377, 'road', 39, 1.32],
    ],
    points: [
      stop(
        'Corner Bakery',
        'bread',
        139,
        188,
        '2 min on foot',
        'First trays out at six. The second batch tends to make it further than the door.',
        [
          [293, 306],
          [244, 278],
        ]
      ),
      stop(
        'Market Stalls',
        'basket',
        670,
        173,
        '4 min on foot',
        'The herb seller keeps especially good tarragon behind the mint.',
        [
          [383, 346],
          [488, 306],
          [534, 185],
        ]
      ),
      stop(
        'Bistro Terrace',
        'fork-knife',
        559,
        383,
        '3 min on foot',
        'Two tables get the last sun. Everyone has known which two since 1963.',
        [
          [408, 346],
          [491, 324],
        ]
      ),
      stop(
        'Copper Workshop',
        'flask',
        297,
        93,
        'The back courtyard',
        'Saucepans can be retinned in the courtyard on weekday mornings.',
        [],
        1.4
      ),
      stop(
        'The Back Stairs',
        'stairs',
        226,
        269,
        'Kitchen entrance',
        'A narrow flight behind the bread shelves saves a little time on the way down.',
        [],
        1.95
      ),
    ],
  },
  wonka: {
    straightRoutes: true,
    home: [368, 250],
    color: '#853e71',
    meters: 0.76,
    labels: [
      ['Factory District', 334, 65, 'area', 0, 1],
      ['Goods Line', 559, 402, 'road', -24, 1.32],
    ],
    points: [
      stop(
        'Factory Gates',
        'door',
        176,
        374,
        '4 min on foot',
        'The smallest door in the gate is the one for ticket holders.',
        [
          [278, 250],
          [263, 343],
          [185, 346],
        ]
      ),
      stop(
        'Village Square',
        'storefront',
        652,
        120,
        '6 min on foot',
        'Children pass the sweet shop on the way to school, then take the same route home twice.',
        [
          [395, 127],
          [559, 124],
        ]
      ),
      stop(
        'Fudge Room',
        'bowl-steam',
        241,
        154,
        '2 min on foot',
        'The windows steam up just before a new batch comes off the marble slab.',
        [[327, 176]]
      ),
      stop(
        'Glass Lift',
        'arrows-out-simple',
        504,
        238,
        'East wall',
        'The lift sometimes leaves the building. Check the indicator before boarding.',
        [],
        1.4
      ),
      stop(
        'Sugar Garden',
        'plant',
        395,
        337,
        'South greenhouse',
        'The gardeners grow candy canes in staggered rows to avoid a rush at Christmas.',
        [],
        1.95
      ),
    ],
  },
  seahaven: {
    straightRoutes: true,
    home: [318, 287],
    color: '#246883',
    meters: 0.88,
    labels: [
      ['Seahaven Island', 355, 87, 'area', 0, 1],
      ['The Gulf', 510, 473, 'water', 0, 1.32],
    ],
    points: [
      stop(
        'Town Square',
        'park',
        386,
        188,
        '4 min on foot',
        'Listen to the bandstand at lunchtime. Requests generally arrive before you make them.',
        [
          [346, 272],
          [340, 219],
        ]
      ),
      stop(
        'The Beach',
        'waves',
        170,
        405,
        '5 min on foot',
        'The little boardwalk at the foot of the street leads right to the Gulf.',
        [
          [272, 346],
          [154, 355],
        ]
      ),
      stop(
        'Travel Agency',
        'suitcase',
        615,
        179,
        '6 min on foot',
        'The office has a very extensive display of reasons to stay home.',
        [
          [436, 281],
          [463, 207],
        ]
      ),
      stop(
        'Newsstand',
        'newspaper',
        460,
        250,
        'East block',
        'Copies of the paper arrive remarkably soon after anything happens.',
        [],
        1.4
      ),
      stop(
        'Garden Gate',
        'flower',
        232,
        278,
        'The neighbourhood',
        'The neighbour across the street is available for a friendly wave throughout the day.',
        [],
        1.95
      ),
    ],
  },
  casablanca: {
    straightRoutes: true,
    home: [272, 253],
    color: '#865134',
    meters: 1.25,
    labels: [
      ['Old Medina', 164, 142, 'area', -12, 1],
      ['Port Road', 525, 229, 'road', 68, 1.32],
    ],
    points: [
      stop(
        'Port Quay',
        'anchor',
        633,
        164,
        '9 min on foot',
        'Watch the harbour traffic from the café at the first bend beyond the customs house.',
        [
          [368, 201],
          [448, 173],
          [575, 133],
        ]
      ),
      stop(
        'Souk',
        'basket',
        111,
        321,
        '4 min on foot',
        'The spice stalls are open until the curtain goes up at the cinema.',
        [
          [229, 306],
          [176, 315],
        ]
      ),
      stop(
        'Cinema',
        'film-reel',
        451,
        411,
        '6 min on foot',
        'A double feature on Sundays gives the orchestra time for supper.',
        [
          [290, 365],
          [380, 337],
        ]
      ),
      stop(
        'Sam’s Entrance',
        'piano-keys',
        355,
        232,
        'Side alley',
        'The pianist has a separate key to the narrow passage behind the stage.',
        [],
        1.4
      ),
      stop(
        'Roof Terrace',
        'coffee',
        269,
        158,
        'Above the café',
        'The best coffee in the building is served up here well after sunrise.',
        [],
        1.95
      ),
    ],
  },
  mayfair: {
    straightRoutes: true,
    home: [176, 281],
    color: '#62638f',
    meters: 0.87,
    labels: [
      ['Grosvenor Square', 374, 176, 'area', 0, 1],
      ['South Row', 482, 436, 'road', 0, 1.32],
    ],
    points: [
      stop(
        'The Promenade',
        'tree',
        374,
        275,
        '4 min on foot',
        'A turn around the square is precisely long enough for an introduction and a rumour.',
        [
          [235, 300],
          [284, 272],
        ]
      ),
      stop(
        'Modiste’s Rooms',
        'coat-hanger',
        544,
        111,
        '7 min on foot',
        'Ask for swatches by the window. Silk changes its mind by candlelight.',
        [
          [216, 117],
          [395, 120],
          [541, 120],
        ]
      ),
      stop(
        'Stationer',
        'pen',
        630,
        395,
        '8 min on foot',
        'Fine paper by the sheet and sealing wax in several indiscreet colours.',
        [
          [173, 426],
          [534, 429],
        ]
      ),
      stop(
        'The Mews',
        'horse',
        96,
        170,
        'Behind the house',
        'The coachmen know who has gone out and precisely when they are expected back.',
        [],
        1.4
      ),
      stop(
        'Rose Walk',
        'flower',
        463,
        334,
        'Garden path',
        'Benedict has left an easel here. No one knows whether the picture is finished.',
        [],
        1.95
      ),
    ],
  },
  bathhouse: {
    home: [334, 167],
    color: '#963e31',
    meters: 0.82,
    labels: [
      ['The Shallows', 556, 204, 'water', 0, 1],
      ['Bathhouse Lane', 213, 380, 'road', 23, 1.32],
    ],
    points: [
      stop(
        'Water Train',
        'train',
        643,
        365,
        '8 min on foot',
        'The little station marks the shallowest stretch of water. Count your tickets before you leave.',
        [
          [337, 343],
          [445, 374],
          [510, 399],
        ]
      ),
      stop(
        'Boiler Room',
        'fire',
        136,
        253,
        '4 min on foot',
        'A short staircase ends beside the furnace. Mind the tiny bundles of coal going the other way.',
        [
          [247, 210],
          [192, 253],
        ]
      ),
      stop(
        'Red Bridge',
        'bridge',
        337,
        346,
        '2 min on foot',
        'Stand aside for guests arriving at sunset. They have been travelling since last night.',
        [[343, 256]]
      ),
      stop(
        'Old Kitchen',
        'bowl-steam',
        182,
        96,
        'North wing',
        'Ask the cook for something wrapped in a leaf to take on the train.',
        [],
        1.4
      ),
      stop(
        'Lift Landing',
        'stairs',
        467,
        170,
        'East gallery',
        'A painted wooden gate opens onto the lift shaft behind the baths.',
        [],
        1.95
      ),
    ],
  },
  pearl: {
    home: [408, 235],
    color: '#22695f',
    meters: 0.72,
    labels: [
      ['Port Royal Cove', 510, 349, 'water', 0, 1],
      ['The Reef', 260, 436, 'water', -10, 1.32],
    ],
    transport: 'boat',
    layer: 'Longboat routes',
    points: [
      stop(
        'Stone Quay',
        'anchor',
        139,
        232,
        '4 min by boat',
        'Tie up beside the shorter timber pier. The longer one belongs to customs.',
        [
          [312, 260],
          [226, 269],
        ]
      ),
      stop(
        'Palm Beach',
        'tree-palm',
        340,
        71,
        '5 min by boat',
        'The crew brings fresh water and empty barrels back from the beach in the morning.',
        [
          [479, 182],
          [445, 111],
        ]
      ),
      stop(
        'Eastern Reef',
        'fish',
        661,
        343,
        '6 min by boat',
        'A break in the coral lets the longboat through on a rising tide.',
        [
          [556, 232],
          [609, 281],
        ]
      ),
      stop(
        'Chandlery',
        'storefront',
        71,
        324,
        'Beyond the quay',
        'The owner sells lamp oil and a surprisingly good sewing kit for torn sails.',
        [],
        1.4
      ),
      stop(
        'Lookout Rock',
        'telescope',
        627,
        108,
        'Cove entrance',
        'A gap in the limestone gives a fine view of incoming ships.',
        [],
        1.95
      ),
    ],
  },
  wakanda: {
    home: [389, 244],
    color: '#875525',
    meters: 1.42,
    labels: [
      ['Birnin Zana', 451, 120, 'area', 0, 1],
      ['River District', 374, 399, 'water', 12, 1.32],
    ],
    points: [
      stop(
        'Hillside Station',
        'tram',
        188,
        198,
        '3 min on foot',
        'The platform curves along the hillside and has a clear view of the falls.',
        [
          [331, 192],
          [253, 201],
        ]
      ),
      stop(
        'Maker’s Market',
        'basket',
        599,
        154,
        '6 min on foot',
        'Textiles on the first terrace, produce on the next and a very good lunch between them.',
        [
          [476, 170],
          [528, 133],
        ]
      ),
      stop(
        'River Steps',
        'waves',
        247,
        337,
        '5 min on foot',
        'The steps end in a shady spot just above the spray.',
        [
          [340, 306],
          [290, 284],
        ]
      ),
      stop(
        'Bronze Foundry',
        'sparkle',
        297,
        120,
        'North terrace',
        'The screen in the bedroom was cast in one of these family workshops.',
        [],
        1.4
      ),
      stop(
        'Garden Bridge',
        'bridge',
        673,
        395,
        'River crossing',
        'A footway separates cyclists from the terrace gardens along the east bank.',
        [],
        1.95
      ),
    ],
  },
  cone: {
    home: [361, 77],
    color: '#a0442a',
    meters: 0.67,
    labels: [
      ['Radiator Springs', 575, 56, 'area', 0, 1],
      ['Route 66', 371, 439, 'road', 0, 1.32],
    ],
    points: [
      stop(
        'Flo’s Diner',
        'fork-knife',
        167,
        343,
        '3 min on foot',
        'The turquoise canopy is visible from the office. Pies rotate daily.',
        [
          [213, 111],
          [192, 278],
        ]
      ),
      stop(
        'Filling Station',
        'drop',
        599,
        327,
        '3 min on foot',
        'Check your tyres before heading into the hills. Local advice comes free with a tank.',
        [
          [538, 96],
          [562, 235],
        ]
      ),
      stop(
        'Motel Pool',
        'waves',
        377,
        179,
        '1 min on foot',
        'The pool occupies the exact centre of the cones. There are round towels to match.',
        [[408, 130]]
      ),
      stop(
        'Front Office',
        'key',
        380,
        269,
        'Inside the forecourt',
        'Sally keeps the keys in the same order as the rooms.',
        [],
        1.4
      ),
      stop(
        'Body Shop',
        'jeep',
        621,
        192,
        'East lot',
        'The paint booth stocks several shades of racing red and one unexpected lavender.',
        [],
        1.95
      ),
    ],
  },
  gstaad: {
    home: [340, 226],
    color: '#466332',
    meters: 1.05,
    labels: [
      ['Saanenland', 500, 83, 'area', 0, 1],
      ['Mountain Stream', 467, 343, 'water', -79, 1.32],
    ],
    points: [
      stop(
        'Village Station',
        'train',
        93,
        195,
        '10 min on foot',
        'The older platform is best for photographs of the red train approaching the bend.',
        [
          [266, 207],
          [213, 195],
        ]
      ),
      stop(
        'Footbridge',
        'bridge',
        482,
        281,
        '4 min on foot',
        'Pause in the middle and look upstream for the chalet with red flowers.',
        [
          [371, 312],
          [448, 297],
        ]
      ),
      stop(
        'Cheese Dairy',
        'house',
        636,
        408,
        '7 min on foot',
        'Fresh curd in the morning. The cheesemaker also repairs cowbells.',
        [
          [392, 287],
          [482, 281],
          [590, 278],
        ]
      ),
      stop(
        'Old Barn',
        'horse',
        204,
        343,
        'Lower pasture',
        'The wooden rail beside the barn is a popular place to leave a bicycle.',
        [],
        1.4
      ),
      stop(
        'Cowbell Meadow',
        'leaf',
        331,
        417,
        'South footpath',
        'The best seats for the evening concert are on the sunny side of the fence.',
        [],
        1.95
      ),
    ],
  },
  arrakis: {
    home: [368, 244],
    color: '#8d4a29',
    meters: 1.38,
    labels: [
      ['Shield Wall', 312, 133, 'area', 25, 1],
      ['Open Erg', 188, 389, 'area', 17, 1.32],
    ],
    transport: 'footprints',
    layer: 'Guided paths',
    points: [
      stop(
        'Wind Trap',
        'wind',
        204,
        108,
        '6 min with guide',
        'Condensation gathers on shaded rock before dawn. Leave the collector covered.',
        [
          [309, 213],
          [222, 170],
        ]
      ),
      stop(
        'Spice Lookout',
        'binoculars',
        559,
        343,
        '8 min with guide',
        'A narrow shelf looks over the sand. Stay well behind the marker stones.',
        [
          [420, 238],
          [519, 303],
        ]
      ),
      stop(
        'Listening Post',
        'radio',
        513,
        235,
        '5 min with guide',
        'The keeper checks the sand from a shelf high on the ridge.',
        [
          [405, 213],
          [457, 219],
        ]
      ),
      stop(
        'Suit Cache',
        'suitcase',
        272,
        188,
        'Under the ledge',
        'The spare filters are sealed in the rock niche beneath the overhang.',
        [],
        1.4
      ),
      stop(
        'Dune Crest',
        'sun',
        615,
        108,
        'Visible from camp',
        'From the shelter, watch the light hit this crest first. The open sand is off limits.',
        [],
        1.95
      ),
    ],
  },
  snowpiercer: {
    home: [377, 244],
    color: '#3c607a',
    meters: 0.82,
    labels: [
      ['Frozen River', 340, 139, 'water', 79, 1],
      ['Old City', 587, 90, 'area', 18, 1.32],
    ],
    points: [
      stop(
        'Garden Car',
        'plant',
        581,
        250,
        '3 min on foot',
        'Watch the gardeners turn the lettuce trays at the end of each shift.',
        [
          [457, 244],
          [522, 241],
        ]
      ),
      stop(
        'Dining Car',
        'fork-knife',
        145,
        250,
        '4 min on foot',
        'The window tables face the sunset on this part of the circuit.',
        [
          [278, 253],
          [188, 256],
        ]
      ),
      stop(
        'Tea Counter',
        'coffee',
        673,
        275,
        '6 min on foot',
        'Bring your own mug if you plan to carry tea between carriages.',
        [
          [504, 244],
          [590, 250],
        ]
      ),
      stop(
        'Linen Cupboard',
        'stack',
        272,
        256,
        'Coach sixteen',
        'Mr Han keeps the warmed towels and the overnight timetable together.',
        [],
        1.4
      ),
      stop(
        'Observation Lounge',
        'armchair',
        467,
        244,
        'Coach eighteen',
        'The second leather chair gives the longest view of the viaduct.',
        [],
        1.95
      ),
    ],
  },
  toledo: {
    home: [377, 207],
    color: '#8f492b',
    meters: 1.02,
    labels: [
      ['Montes de Toledo', 497, 83, 'area', 0, 1],
      ['Vineyard', 599, 380, 'area', -34, 1.32],
    ],
    points: [
      stop(
        'Olive Grove',
        'tree',
        154,
        241,
        '4 min on foot',
        'The Professor recommends counting trees to pass the time. The answer is in the appendix.',
        [
          [284, 309],
          [207, 290],
        ]
      ),
      stop(
        'Pool Terrace',
        'waves',
        568,
        198,
        '3 min on foot',
        'The clearest view of the valley is from the steps beyond the pool.',
        [
          [451, 195],
          [494, 198],
        ]
      ),
      stop(
        'The Gate',
        'door',
        383,
        429,
        '5 min on foot',
        'The driver waits here under the trees until everyone has picked a city name.',
        [
          [380, 303],
          [365, 368],
        ]
      ),
      stop(
        'Classroom',
        'books',
        312,
        290,
        'West wing',
        'The old dining hall has the coolest floor in the house and the strictest seating plan.',
        [],
        1.4
      ),
      stop(
        'Kitchen Window',
        'fork-knife',
        429,
        278,
        'East wing',
        'The first plate of tortilla tends to disappear halfway across the courtyard.',
        [],
        1.95
      ),
    ],
  },
};
export const stayNeighborhoods: Neighborhood[] = stayKeys.map(id => {
  const { title, location, date } = stays[id];
  const area = areas[id];
  return {
    id,
    title,
    location,
    year: date,
    transport: 'person-simple-walk',
    layer: 'Walking routes',
    trail: area.color,
    ...area,
  };
});
