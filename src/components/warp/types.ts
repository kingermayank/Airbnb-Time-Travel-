export type TeleportationMethodId = 'delorean' | 'tardis' | 'time-stone';

export interface WarpDesignSpellProps {
  method: TeleportationMethodId;
  destinationImage?: string;
  listingTitle: string;
  listingDate: string;
  destinationBgColor: string;
  reducedMotion: boolean;
  onComplete: () => void;
}

/** Tight, tactile Design Spell pacing in ms for each 3D vehicle */
export const WARP_SPELL_DURATION_MS: Record<TeleportationMethodId, number> = {
  delorean: 3250,
  tardis: 3300,
  'time-stone': 3250,
};

export const REDUCED_MOTION_DURATION_MS = 1400;

export const VEHICLE_MODEL_PATHS: Record<TeleportationMethodId, string> = {
  delorean: '/models/delorean.glb',
  tardis: '/models/tardis.glb',
  'time-stone': '/models/timestone.glb',
};

export const VEHICLE_DISPLAY_NAMES: Record<TeleportationMethodId, string> = {
  delorean: 'DeLorean DMC-12',
  tardis: 'TARDIS Unit',
  'time-stone': 'Eye of Agamotto',
};

export const VEHICLE_SPELL_HINTS: Record<TeleportationMethodId, string> = {
  delorean: 'Click to toggle gull-wing doors',
  tardis: 'Click to pulse lantern & phase',
  'time-stone': 'Click to open the golden iris',
};
