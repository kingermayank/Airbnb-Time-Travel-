/**
 * Rich storytelling, atmospheric lighting, ambient soundscape, and 3D world-building
 * profiles for all 15 WarpBnB destinations.
 *
 * Powers both:
 *  - DepthWorldCanvas (era-matched relighting, depth fog, volumetric atmospheric FX)
 *  - ArrivalWorldExperience (in-character host transmissions reacting to vehicle/insurance/guests,
 *    interactive 3D field notes, and deadpan Emergency Extraction responses)
 */
import type { TeleportationMethodId } from '../components/warp/types';
import { slugifyListingTitle } from './listing-slug';

export type EraAtmosphereKind =
  | 'mars-dust'
  | 'atlantis-caustics'
  | 'tokyo-neon-rain'
  | 'pandora-spores'
  | 'titanic-mist'
  | 'lascaux-fire'
  | 'area51-searchlight'
  | 'golden-marble'
  | 'egypt-sunbeams'
  | 'lunar-earthlight'
  | 'berlin-snow'
  | 'bermuda-anomaly'
  | 'federation-clean'
  | 'persia-embers'
  | 'manhattan-amber';

export type EraAmbienceKind =
  | 'mars-wind'
  | 'underwater'
  | 'cyber-rain'
  | 'jungle-night'
  | 'ocean-deck'
  | 'cave-fire'
  | 'desert-hum'
  | 'palace-breeze'
  | 'space-station'
  | 'city-night';

export interface WorldHotspot {
  id: string;
  /** Normalized image UV coordinates (0..1 left-to-right, 0..1 top-to-bottom) */
  u: number;
  v: number;
  label: string;
  detail: string;
  tag: string;
}

export interface EraWorldProfile {
  slug: string;
  eraTag: string;
  coordinates: string;
  atmosphere: EraAtmosphereKind;
  ambience: EraAmbienceKind;
  /** Primary 3D directional key light tint [r, g, b] in 0..1 */
  lightColor: [number, number, number];
  /** Depth-weighted atmospheric haze color [r, g, b] in 0..1 */
  fogColor: [number, number, number];
  /** UI & optical accent hex */
  accentHex: string;
  /** Depth haze strength (0.08 .. 0.35) */
  fogDensity: number;
  /** 3D depth relief amplitude */
  depthScale: number;
  /** Default host speaker name for arrival transmission */
  hostSpeaker: string;
  hostRole: string;
  /** Interactive 3D world field notes */
  hotspots: WorldHotspot[];
  /** Custom deadpan line when pressing Emergency Extraction without insurance */
  extractionDenied: string;
  /** Bespoke vehicle-specific arrival reaction lines */
  vehicleArrivals: Record<TeleportationMethodId, string>;
}

const PROFILES: EraWorldProfile[] = [
  {
    slug: 'mars-colony-pod-olympus-mons',
    eraTag: '2050 CE · THARSIS PLATEAU',
    coordinates: '18.65° N, 226.2° E · SOL 1,402',
    atmosphere: 'mars-dust',
    ambience: 'mars-wind',
    lightColor: [1.0, 0.72, 0.48],
    fogColor: [0.46, 0.24, 0.14],
    accentHex: '#F97316',
    fogDensity: 0.24,
    depthScale: 0.38,
    hostSpeaker: 'Elon',
    hostRole: 'Olympus Base Host',
    hotspots: [
      { id: 'airlock', u: 0.34, v: 0.44, tag: 'HABITAT', label: 'Pressurized Dome Airlock', detail: 'Internal pressure steady at 0.98 atm. Please cycle both seals—Martian regolith ruins the linen sheets.' },
      { id: 'rover', u: 0.64, v: 0.56, tag: 'TRANSPORT', label: 'Complimentary Pressurized Rover', detail: 'Battery at 94%. Keys are taped inside the glovebox; avoid crater rim after 18:00 Sol time.' },
      { id: 'ridge', u: 0.52, v: 0.22, tag: 'HORIZON', label: 'Olympus Mons Caldera Rim', detail: '21.9 km summit elevation. Thin CO₂ haze clears right before blue Martian sunset.' },
    ],
    extractionDenied: 'Extraction denied. Next unscheduled Starship return window is in 26 months.',
    vehicleArrivals: {
      delorean: 'Airlock sensors logged a stainless-steel coupe braking from 88 MPH across the regolith. Tire tracks are now a permanent Martian landmark.',
      tardis: 'A vintage blue British box just materialized beside Solar Array 4. Base AI classified it as "non-compliant cargo" and opened the guest hatch anyway.',
      'time-stone': 'Unusual emerald radiation spike detected above the caldera. Oxygen scrubbers compensated automatically—welcome to Olympus Mons.',
    },
  },
  {
    slug: 'crystal-villa-atlantis',
    eraTag: 'c. 9600 BCE · INNER RING',
    coordinates: '31.14° N, 24.18° W · PRE-SUBMERSION',
    atmosphere: 'atlantis-caustics',
    ambience: 'underwater',
    lightColor: [0.52, 0.92, 1.0],
    fogColor: [0.06, 0.26, 0.36],
    accentHex: '#38BDF8',
    fogDensity: 0.22,
    depthScale: 0.40,
    hostSpeaker: 'Thalassa',
    hostRole: 'Keeper of the Crystal Pier',
    hotspots: [
      { id: 'spire', u: 0.50, v: 0.30, tag: 'ENERGY', label: 'Orichalcum Resonance Spire', detail: 'Powers the villa climate dome and ambient bioluminescence. Do not place modern smartphones within 3 cubits.' },
      { id: 'water', u: 0.28, v: 0.74, tag: 'HYDROLOGY', label: 'Tidal Lagoon Basin', detail: 'Sea level is holding 14 meters below the terrace. Verified pre-cataclysm window.' },
      { id: 'terrace', u: 0.72, v: 0.54, tag: 'ARCHITECTURE', label: 'Quartzite Colonnade', detail: 'Hand-carved crystal quartz refracts ocean light across the main sleeping pavilion.' },
    ],
    extractionDenied: 'Extraction coverage not found. Complimentary breathing reeds are stored under the sink.',
    vehicleArrivals: {
      delorean: 'Your silver chariot hydroplaned smoothly across the harbor canal before settling on the crystal pier. Local fishermen remain deeply confused.',
      tardis: 'The blue wooden shrine materialized three cubits above the lagoon with an impressive splash. Dry robes await inside the atrium.',
      'time-stone': 'The High Council felt your emerald fold ripple through the orichalcum grid. Fortunately, they assumed it was a routine tide calibration.',
    },
  },
  {
    slug: 'neo-showa-capsule-pod-parallel-tokyo',
    eraTag: '2087 CE (PARALLEL) · NEO-SHINJUKU',
    coordinates: '35.69° N, 139.70° E · BRANCH B-9',
    atmosphere: 'tokyo-neon-rain',
    ambience: 'cyber-rain',
    lightColor: [0.55, 0.88, 1.0],
    fogColor: [0.07, 0.14, 0.18],
    accentHex: '#22D3EE',
    fogDensity: 0.24,
    depthScale: 0.36,
    hostSpeaker: 'Kenji',
    hostRole: 'Sector 4 Capsule Concierge',
    hotspots: [
      { id: 'window', u: 0.52, v: 0.42, tag: 'SKYLINE', label: 'Rain-Drenched Showa Megatower', detail: 'Acid-neutralized drizzle falls 310 nights a year. Neon smog peaks around midnight.' },
      { id: 'crt', u: 0.22, v: 0.58, tag: 'MEDIA', label: 'Analog-Holo CRT Terminal', detail: 'Tuned to Parallel NHK Channel 7. Broadcasts alternate-history 1989 news in 8K.' },
      { id: 'lounge', u: 0.76, v: 0.68, tag: 'QUARTERS', label: 'Acoustic Sleep Alcove', detail: 'Soundproofed against mag-lev freight trains passing 12 floors below.' },
    ],
    extractionDenied: 'Extraction denied. Please avoid making eye contact with your parallel-timeline self in the lobby.',
    vehicleArrivals: {
      delorean: 'Roof-deck cameras caught twin flame trails along Skyway 9. Automated traffic enforcement tried to ticket you in Yen that no longer exists.',
      tardis: 'Your police box fit into Micro-Bay 04 with 2 centimeters to spare. Building management appreciates your compact exterior footprint.',
      'time-stone': 'Sub-dimensional phase shift registered clean in Neo-Shinjuku. Your capsule keycard is already synced to your biometric drift.',
    },
  },
  {
    slug: 'shah-jahans-marble-suite-agra',
    eraTag: '1650 CE · YAMUNA RIVERFRONT',
    coordinates: '27.17° N, 78.04° E · MUGHAL COURT',
    atmosphere: 'golden-marble',
    ambience: 'palace-breeze',
    lightColor: [1.0, 0.86, 0.66],
    fogColor: [0.36, 0.28, 0.24],
    accentHex: '#F59E0B',
    fogDensity: 0.18,
    depthScale: 0.38,
    hostSpeaker: 'Royal Chamberlain',
    hostRole: 'Agra Court Steward',
    hotspots: [
      { id: 'marble', u: 0.50, v: 0.36, tag: 'CRAFT', label: 'Makrana Marble Pavilion', detail: 'Translucent white marble shifts from pale rose at dawn to liquid silver under moonlight.' },
      { id: 'garden', u: 0.48, v: 0.74, tag: 'GROUNDS', label: 'Charbagh Reflecting Lawn', detail: 'Fresh rosewater channels maintained daily by court gardeners.' },
      { id: 'inlay', u: 0.72, v: 0.48, tag: 'DETAIL', label: 'Pietra Dura Gem Inlay', detail: 'Lapis lazuli, jasper, and carnelian set directly into carved stone. Strictly look, do not pry.' },
    ],
    extractionDenied: 'Extraction denied. The Emperor has invited you to remain for the monsoon architectural review.',
    vehicleArrivals: {
      delorean: 'The palace guards were startled by your roaring steel carriage, though the court astronomers declared it an auspicious omen.',
      tardis: 'Your cobalt pavilion appeared silently beside the cypress trees. The gardeners politely swept around it.',
      'time-stone': 'A ring of golden light parted the evening mist over the Yamuna. Chai and rose-petal sherbet have been sent to your suite.',
    },
  },
  {
    slug: 'first-class-suite-rms-titanic',
    eraTag: 'APRIL 1912 · NORTH ATLANTIC',
    coordinates: '41.73° N, 49.94° W · ALT-TIMELINE',
    atmosphere: 'titanic-mist',
    ambience: 'ocean-deck',
    lightColor: [0.82, 0.90, 1.0],
    fogColor: [0.12, 0.20, 0.30],
    accentHex: '#60A5FA',
    fogDensity: 0.22,
    depthScale: 0.38,
    hostSpeaker: 'Chief Purser McElroy',
    hostRole: 'White Star Line Steward',
    hotspots: [
      { id: 'promenade', u: 0.50, v: 0.44, tag: 'DECK', label: 'Private Promenade Suite', detail: 'Unobstructed North Atlantic views. Alternate-timeline navigation verified 100% iceberg-free.' },
      { id: 'lifeboat', u: 0.28, v: 0.62, tag: 'SAFETY', label: 'Reserved Davit Assignment', detail: 'Purely precautionary in this timeline, though we upgraded the seating capacity just in case.' },
      { id: 'dining', u: 0.72, v: 0.54, tag: 'SERVICE', label: 'First-Class Dinner Service', detail: 'Ten-course menu begins at 7:30 PM sharp. Evening dress provided in your wardrobe.' },
    ],
    extractionDenied: 'Extraction unavailable mid-crossing. Fortunately, this timeline arrives in New York on schedule.',
    vehicleArrivals: {
      delorean: 'Quite a dramatic entrance onto the boat deck at 88 knots. The Captain asks that you please leave the gull-wing doors closed during high wind.',
      tardis: 'A curious London call box materialized outside Parlor Suite B-52. The stewards assumed it was eccentric luggage from Southampton.',
      'time-stone': 'You stepped cleanly through the sea mist without disturbing the string quartet. Champagne is chilling on the sideboard.',
    },
  },
  {
    slug: 'floating-mountain-bungalow-pandora',
    eraTag: '2154 CE · HALLELUJAH MOUNTAINS',
    coordinates: 'ALPHA CENTAURI A · FLUX VORTEX',
    atmosphere: 'pandora-spores',
    ambience: 'jungle-night',
    lightColor: [0.46, 0.96, 0.78],
    fogColor: [0.06, 0.24, 0.22],
    accentHex: '#34D399',
    fogDensity: 0.25,
    depthScale: 0.42,
    hostSpeaker: 'Grace',
    hostRole: 'Orbital Field Biologist',
    hotspots: [
      { id: 'vines', u: 0.32, v: 0.34, tag: 'ALTITUDE', label: 'Magnetic Tether Vines', detail: 'Superconducting unobtanium veins hold this bungalow 1,400 meters above the canopy.' },
      { id: 'spores', u: 0.64, v: 0.52, tag: 'FLORA', label: 'Bioluminescent Woodsprites', detail: 'Harmless drifting seeds of the Sacred Tree—they glow brighter when you hold still.' },
      { id: 'pad', u: 0.52, v: 0.74, tag: 'MASK CHECK', label: 'Exopack Oxygen Locker', detail: 'Remember: Pandora air is non-breathable for humans outside the filtered veranda.' },
    ],
    extractionDenied: 'Extraction denied. Keep your exopack charged and stay friendly with the local ikran.',
    vehicleArrivals: {
      delorean: 'Hover-conversion held steady in the magnetic vortex—impressive, considering standard RDA gyroscopes fail here.',
      tardis: 'Your blue box drifted gently beside the waterfall cliff before locking onto our timber deck. The woodsprites seem fascinated by it.',
      'time-stone': 'Seamless mystic arrival with zero rotor wash—the surrounding banshees didn’t even wake up.',
    },
  },
  {
    slug: 'nile-villa-ancient-egypt',
    eraTag: '330 BCE · WEST BANK NILE',
    coordinates: '25.68° N, 32.64° E · OLD KINGDOM LINEAGE',
    atmosphere: 'egypt-sunbeams',
    ambience: 'palace-breeze',
    lightColor: [1.0, 0.84, 0.52],
    fogColor: [0.42, 0.30, 0.16],
    accentHex: '#EAB308',
    fogDensity: 0.20,
    depthScale: 0.38,
    hostSpeaker: 'Imhotep',
    hostRole: 'Royal Estate Architect',
    hotspots: [
      { id: 'columns', u: 0.48, v: 0.42, tag: 'SANDSTONE', label: 'Lotus-Capital Courtyard', detail: 'Engineered to catch cool northern Nile breezes even at peak noon.' },
      { id: 'river', u: 0.72, v: 0.66, tag: 'NILE', label: 'Private Felucca Landing', detail: 'Inundation levels are optimal; fresh dates and figs arrive by reed skiff at sunrise.' },
      { id: 'cats', u: 0.28, v: 0.68, tag: 'HOUSE RULES', label: 'Resident Temple Cats', detail: 'Strictly worshipped on premises. They own the sunlit limestone cushions.' },
    ],
    extractionDenied: 'Extraction denied. The sundial says you still owe three harvests of hospitality.',
    vehicleArrivals: {
      delorean: 'Your gleaming silver chariot kicked up half a dune along the reed bank. The scribes are already sketching it in hieroglyphs.',
      tardis: 'A strange blue obelisk appeared beside the lotus pool. The temple cats inspected it and approved.',
      'time-stone': 'The emerald light shimmered like the Eye of Horus across the courtyard. Your linen chambers are cool and ready.',
    },
  },
  {
    slug: 'lunar-hilton-penthouse-moon',
    eraTag: '2156 CE · SEA OF TRANQUILITY',
    coordinates: '0.67° N, 23.47° E · 0.16G SUITE',
    atmosphere: 'lunar-earthlight',
    ambience: 'space-station',
    lightColor: [0.76, 0.84, 1.0],
    fogColor: [0.08, 0.10, 0.18],
    accentHex: '#818CF8',
    fogDensity: 0.14,
    depthScale: 0.36,
    hostSpeaker: 'Commander Vance',
    hostRole: 'Lunar Hilton Concierge',
    hotspots: [
      { id: 'earth', u: 0.52, v: 0.30, tag: 'VIEW', label: 'Unobstructed Earthrise Window', detail: 'Triple-pane sapphire glass rated against micrometeorites. Earth never sets from this latitude.' },
      { id: 'grav', u: 0.30, v: 0.62, tag: 'GRAVITY', label: '1/6th Gravity Lounge', detail: 'Pour champagne slowly—droplets take six times longer to settle.' },
      { id: 'dock', u: 0.74, v: 0.66, tag: 'TRANSIT', label: 'Tranquility Shuttle Concourse', detail: 'Complimentary regolith rover tour departs every Earth hour.' },
    ],
    extractionDenied: 'Extraction denied. Orbital shuttle standby list currently stretches to next lunar noon.',
    vehicleArrivals: {
      delorean: 'Zero-atmosphere tire marks confirmed on Pad 02. Vacuum seals engaged before cabin decompression.',
      tardis: 'Your police box materialized cleanly inside the pressurized atrium—saving us an entire airlock cycle.',
      'time-stone': 'Portal opened with zero pressure loss across the sapphire dome. Earthlight is especially bright tonight.',
    },
  },
  {
    slug: 'cave-dwelling-lascaux',
    eraTag: '15,000 BCE · DORDOGNE VALLEY',
    coordinates: '45.05° N, 1.17° E · UPPER PALEOLITHIC',
    atmosphere: 'lascaux-fire',
    ambience: 'cave-fire',
    lightColor: [1.0, 0.58, 0.24],
    fogColor: [0.22, 0.12, 0.06],
    accentHex: '#F97316',
    fogDensity: 0.24,
    depthScale: 0.42,
    hostSpeaker: 'Grok',
    hostRole: '17,026 Moons Superhost',
    hotspots: [
      { id: 'hearth', u: 0.50, v: 0.68, tag: 'HEATING', label: 'Central Flint Hearth', detail: 'Hand-tended oak fire. Please do not extinguish—re-lighting takes 40 minutes and considerable shouting.' },
      { id: 'art', u: 0.30, v: 0.42, tag: 'GALLERY', label: 'Fresh Ochre Bison Murals', detail: 'Painted last full moon. Still drying—do not lean backpacks against the limestone.' },
      { id: 'mouth', u: 0.70, v: 0.36, tag: 'SECURITY', label: 'Elevated Cave Entrance', detail: 'Positioned well above saber-tooth line of sight. Mammoth fur throws inside.' },
    ],
    extractionDenied: 'Extraction denied. Grok says stay, share roasted mammoth, learn flint knapping.',
    vehicleArrivals: {
      delorean: 'Loud shiny metal mammoth scared three bison out of the valley. Grok impressed by fire stripes on grass.',
      tardis: 'Big blue square tree appeared with loud breathing noise. Grok poked it with spear; seems sturdy.',
      'time-stone': 'Green sky-circle opened without disturbing the fire. Grok approves of quiet magic.',
    },
  },
  {
    slug: 'classified-barracks-area-51',
    eraTag: '1962 CE · GROOM LAKE, NEVADA',
    coordinates: '37.24° N, 115.81° W · CLEARANCE LEVEL [REDACTED]',
    atmosphere: 'area51-searchlight',
    ambience: 'desert-hum',
    lightColor: [0.68, 0.96, 0.72],
    fogColor: [0.08, 0.14, 0.10],
    accentHex: '#22C55E',
    fogDensity: 0.22,
    depthScale: 0.36,
    hostSpeaker: 'Handler [REDACTED]',
    hostRole: 'Sector 4 Operations',
    hotspots: [
      { id: 'hangar', u: 0.48, v: 0.42, tag: 'CLASSIFIED', label: 'Hangar 18 Perimeter', detail: 'Official weather-balloon storage. Any metallic humming you hear after 02:00 is strictly wind.' },
      { id: 'tower', u: 0.74, v: 0.34, tag: 'RADAR', label: 'Dry Lake Searchlight Array', detail: 'Keep guest badge visible at all times. Cameras automatically redact unlicensed photography.' },
      { id: 'bunk', u: 0.26, v: 0.68, tag: 'QUARTERS', label: 'Contractor Barracks B-2', detail: 'Includes standard-issue cot, black coffee, and a 48-page NDA already signed in your handwriting.' },
    ],
    extractionDenied: 'Extraction request [REDACTED]. You were never here in the first place.',
    vehicleArrivals: {
      delorean: 'Base radar clocked an unidentified 1981 prototype on Runway 32. We’ve filed it under "experimental weather balloon."',
      tardis: 'An anomalous British structure appeared inside Hangar 18. Scientists are trying not to stare at it.',
      'time-stone': 'Unauthorized dimensional aperture logged. Please sign Form 88-B before inspecting the non-existent saucer.',
    },
  },
  {
    slug: 'research-platform-bermuda-triangle',
    eraTag: '1953 CE (?) · SARGASSO SEA',
    coordinates: '25.00° N, 71.00° W · COMPASS: SPINNING',
    atmosphere: 'bermuda-anomaly',
    ambience: 'ocean-deck',
    lightColor: [0.40, 0.92, 0.88],
    fogColor: [0.06, 0.22, 0.24],
    accentHex: '#14B8A6',
    fogDensity: 0.24,
    depthScale: 0.38,
    hostSpeaker: 'Dr. Vance (Tuesday’s Shift)',
    hostRole: 'Temporal Buoy Station',
    hotspots: [
      { id: 'deck', u: 0.50, v: 0.46, tag: 'INSTRUMENTS', label: 'Magnetic Anomaly Console', detail: 'Every compass on deck points gently toward the coffee machine. Perfectly normal here.' },
      { id: 'horizon', u: 0.26, v: 0.34, tag: 'WEATHER', label: 'Luminous Green Fog Bank', detail: 'Occasionally drifts across the platform and drops 1940s postcards onto the catwalk.' },
      { id: 'radio', u: 0.74, v: 0.64, tag: 'COMMS', label: 'Shortwave Receiver', detail: 'Picks up jazz from 1938 and tomorrow’s weather forecast simultaneously.' },
    ],
    extractionDenied: 'Extraction denied. We tried sending a boat last week; it arrived yesterday.',
    vehicleArrivals: {
      delorean: 'Your clock read three different Tuesdays on arrival, which actually puts you right on schedule for the Triangle.',
      tardis: 'Honestly, a time-traveling phone booth is the least unusual thing to show up on Deck 2 this month.',
      'time-stone': 'Your emerald portal harmonized nicely with the local electromagnetic fog. Welcome aboard—whenever you are.',
    },
  },
  {
    slug: 'federation-ambassador-suite-earth',
    eraTag: '2364 CE · SAN FRANCISCO PRESIDIO',
    coordinates: 'STARDATE 41153.7 · SECTOR 001',
    atmosphere: 'federation-clean',
    ambience: 'space-station',
    lightColor: [0.74, 0.88, 1.0],
    fogColor: [0.10, 0.14, 0.24],
    accentHex: '#6366F1',
    fogDensity: 0.14,
    depthScale: 0.34,
    hostSpeaker: 'Protocol Officer T’Pol',
    hostRole: 'Starfleet Diplomatic Wing',
    hotspots: [
      { id: 'replicator', u: 0.30, v: 0.52, tag: 'AMENITY', label: 'Molecular Food Replicator', detail: 'Calibrated for 4,200 planetary cuisines. "Tea, Earl Grey, hot" executes in 1.4 seconds.' },
      { id: 'window', u: 0.56, v: 0.34, tag: 'BAY VIEW', label: 'Starfleet Headquarters Panorama', detail: 'Orbital shuttles depart smoothly over the Golden Gate every four minutes.' },
      { id: 'lcars', u: 0.76, v: 0.58, tag: 'INTERFACE', label: 'LCARS Environmental Panel', detail: 'Adjust lighting, gravity, and universal translator dialects with a single touch.' },
    ],
    extractionDenied: 'Extraction denied per Temporal Prime Directive Section 47. Enjoy your stay responsibly.',
    vehicleArrivals: {
      delorean: 'Temporal Investigations noted your plutonium-powered arrival with raised eyebrows, yet cleared you for diplomatic lodging.',
      tardis: 'Sensors detected a vessel larger on the inside than outside. Starfleet Engineering has requested an inspection at your convenience.',
      'time-stone': 'Non-standard subspace fold completed within acceptable tolerances. Your quarters are prepared.',
    },
  },
  {
    slug: 'alexanders-campaign-tent-persia',
    eraTag: '330 BCE · PERSEPOLIS CAMP',
    coordinates: '29.93° N, 52.89° E · ROYAL PAVILION',
    atmosphere: 'persia-embers',
    ambience: 'cave-fire',
    lightColor: [1.0, 0.76, 0.42],
    fogColor: [0.34, 0.22, 0.12],
    accentHex: '#D97706',
    fogDensity: 0.20,
    depthScale: 0.38,
    hostSpeaker: 'Hephaestion',
    hostRole: 'Royal Quartermaster',
    hotspots: [
      { id: 'canopy', u: 0.50, v: 0.32, tag: 'PAVILION', label: 'Crimson Silk Command Canopy', detail: 'Woven for the Persian royal court and recently acquired under vigorous diplomatic circumstances.' },
      { id: 'map', u: 0.34, v: 0.64, tag: 'STRATEGY', label: 'Bronze Campaign Table', detail: 'Maps extend to the edge of the known world. Please do not spoil future borders.' },
      { id: 'camp', u: 0.74, v: 0.56, tag: 'GROUNDS', label: 'Bucephalus Paddock Nearby', detail: 'Complimentary spiced wine; occasional Macedonian trumpet drills at dawn.' },
    ],
    extractionDenied: 'Extraction denied. Alexander says retreat is not in the vocabulary.',
    vehicleArrivals: {
      delorean: 'Forty thousand phalanx soldiers paused to admire your roaring iron chariot. Alexander asked how fast it crosses the Tigris.',
      tardis: 'A strange blue shrine materialized beside the supply wagons. The Macedonian seers declared victory assured.',
      'time-stone': 'You emerged from golden fire without alerting a single sentry. The quartermaster has poured chilled Persian wine.',
    },
  },
  {
    slug: 'manhattan-loft-new-york',
    eraTag: '1990 CE · SOHO, MANHATTAN',
    coordinates: '40.72° N, 74.00° W · PRE-INTERNET NYC',
    atmosphere: 'manhattan-amber',
    ambience: 'city-night',
    lightColor: [1.0, 0.82, 0.58],
    fogColor: [0.24, 0.16, 0.12],
    accentHex: '#F59E0B',
    fogDensity: 0.16,
    depthScale: 0.35,
    hostSpeaker: 'Marco',
    hostRole: 'SoHo Cast-Iron Loft Host',
    hotspots: [
      { id: 'windows', u: 0.52, v: 0.36, tag: 'SOHO', label: '14-Foot Cast-Iron Windows', detail: 'Golden afternoon light over Mercer Street. Zero smartphones in sight, $1 pizza downstairs.' },
      { id: 'stereo', u: 0.28, v: 0.64, tag: 'AUDIO', label: 'Hi-Fi Vinyl & Cassette Deck', detail: 'Fully stocked with 1990 pressings and a fresh stack of Blockbuster VHS tapes.' },
      { id: 'phone', u: 0.74, v: 0.62, tag: 'OFFLINE', label: 'Answering Machine (Zero Wi-Fi)', detail: 'True digital detox—nobody can Slack you for another 23 years.' },
    ],
    extractionDenied: 'Extraction denied. Honestly, with 1990 Manhattan rent, why would you leave?',
    vehicleArrivals: {
      delorean: 'Double-parked a smoking DeLorean on Mercer Street and not a single New Yorker even looked up. Peak 1990.',
      tardis: 'A blue phone booth popped onto the sidewalk—three people immediately tried to make a collect call from it.',
      'time-stone': 'Smooth portal drop right into the freight elevator lobby. Grab a bagel on the corner before noon.',
    },
  },
  {
    slug: 'resistance-safehouse-loft-berlin',
    eraTag: '1944 CE · KREUZBERG, BERLIN',
    coordinates: '52.50° N, 13.40° E · BLACKOUT PROTOCOL',
    atmosphere: 'berlin-snow',
    ambience: 'city-night',
    lightColor: [0.76, 0.82, 0.90],
    fogColor: [0.12, 0.14, 0.18],
    accentHex: '#94A3B8',
    fogDensity: 0.22,
    depthScale: 0.36,
    hostSpeaker: 'Clara',
    hostRole: 'Safehouse Coordinator',
    hotspots: [
      { id: 'radio', u: 0.32, v: 0.58, tag: 'COMMS', label: 'Hidden Shortwave Set', detail: 'Tuned quietly to encrypted London broadcasts behind the false bookshelf panel.' },
      { id: 'blackout', u: 0.56, v: 0.36, tag: 'PROTOCOL', label: 'Blackout Curtains', detail: 'Keep heavy wool drapes sealed after dusk—zero light leakage onto the courtyard.' },
      { id: 'papers', u: 0.74, v: 0.66, tag: 'DOCUMENTS', label: 'Period Transit Papers', detail: 'Stamped and waiting on the oak desk. Memorize your cover name before stepping out.' },
    ],
    extractionDenied: 'Extraction coverage not active. Keep curtains drawn until the next safe corridor opens.',
    vehicleArrivals: {
      delorean: 'Thankfully your arrival flash looked like distant lightning. Vehicle is concealed under canvas in the courtyard.',
      tardis: 'Quiet materialization inside the attic rafters—not a single floorboard creaked.',
      'time-stone': 'Clean silent entry behind the blackout drapes. Hot tea is waiting by the stove.',
    },
  },
];

const DEFAULT_PROFILE: EraWorldProfile = PROFILES[0];

export function getEraWorldProfile(listingTitle: string): EraWorldProfile {
  const slug = slugifyListingTitle(listingTitle);
  const exact = PROFILES.find((p) => p.slug === slug);
  if (exact) return exact;

  const lower = listingTitle.toLowerCase();
  const fuzzy = PROFILES.find((p) => {
    const firstWord = p.slug.split('-')[0];
    return lower.includes(firstWord);
  });
  return fuzzy ?? DEFAULT_PROFILE;
}

export function getListingDepthMapUrl(listingTitle: string): string {
  const profile = getEraWorldProfile(listingTitle);
  return `/depth/${profile.slug}.png`;
}

export function buildHostArrivalMessage(
  profile: EraWorldProfile,
  vehicle: TeleportationMethodId,
  guestCount: number,
  insuranceSelected: boolean,
): string {
  const base = profile.vehicleArrivals[vehicle];
  const partyNote = guestCount > 1 ? ` Quarters are prepared for all ${guestCount} travelers.` : '';
  const insuranceNote = insuranceSelected
    ? ' Your Emergency Extraction tether is live.'
    : ' Note: Emergency Extraction was declined—tread carefully.';
  return `${base}${partyNote}${insuranceNote}`;
}
