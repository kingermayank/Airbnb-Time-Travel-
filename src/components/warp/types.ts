export type TeleportationMethodId = 'delorean' | 'tardis' | 'time-stone';

export interface WarpOrigin {
  /** Offset from the viewport centre and scale relative to the first studio frame. */
  x: number;
  y: number;
  scale: number;
  fromButton: boolean;
  button: {
    rect: DOMRectReadOnly;
    label: string;
    font: string;
    background: string;
    color: string;
  };
}

export interface WarpDesignSpellProps {
  active: boolean;
  origin?: WarpOrigin;
  method: TeleportationMethodId;
  listingTitle: string;
  reducedMotion: boolean;
  onArrival: () => void;
  onReveal: (opacity: number, radius?: string) => void;
  onComplete: () => void;
}

export const REDUCED_MOTION_DURATION_MS = 480;

// The checkout choices use the original illustrations and their hover loops.
export const VEHICLE_ART = {
  delorean: { icon: '/images/vehicles/delorean.png', video: '/images/vehicles/delorean.mp4' },
  tardis: { icon: '/images/vehicles/tardis.png', video: '/images/vehicles/tardis.mp4' },
  'time-stone': { icon: '/images/vehicles/timestone.png', video: '/images/vehicles/timestone.mp4' },
} satisfies Record<TeleportationMethodId, { icon: string; video: string }>;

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
