export type TeleportationMethodId = 'delorean' | 'tardis' | 'time-stone';

export interface WarpSequenceProps {
  method: TeleportationMethodId;
  listingTitle: string;
  listingDate: string;
  listingImage: string;
  guestCount: number;
  durationLabel?: string;
  insuranceSelected: boolean;
  reducedMotion: boolean;
  destinationBgColor: string;
  onComplete: () => void;
}

export interface WarpSceneProps {
  /** Normalized progress from 0 to 1 across the full sequence duration */
  progressRef: React.MutableRefObject<number>;
  listingTitle: string;
  listingDate: string;
  listingImage: string;
  destinationYear: number;
  isBCE: boolean;
  destinationBgColor: string;
}

/** Total cinematic duration in ms for each vehicle's warp sequence */
export const WARP_DURATION_MS: Record<TeleportationMethodId, number> = {
  delorean: 5800,
  tardis: 6000,
  'time-stone': 5900,
};

export const REDUCED_MOTION_DURATION_MS = 2200;

export interface ParsedDestinationTime {
  displayLabel: string;
  numericYear: number;
  isBCE: boolean;
  monthLabel: string;
  dayLabel: string;
  /** Signed astronomical year (negative for BCE) used for counter interpolation */
  signedYear: number;
}

const MONTH_ABBRS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
] as const;

const MONTH_PATTERNS: Array<{ re: RegExp; abbr: string }> = [
  { re: /jan/i, abbr: 'JAN' },
  { re: /feb/i, abbr: 'FEB' },
  { re: /mar/i, abbr: 'MAR' },
  { re: /apr/i, abbr: 'APR' },
  { re: /may/i, abbr: 'MAY' },
  { re: /jun/i, abbr: 'JUN' },
  { re: /jul/i, abbr: 'JUL' },
  { re: /aug/i, abbr: 'AUG' },
  { re: /sep/i, abbr: 'SEP' },
  { re: /oct/i, abbr: 'OCT' },
  { re: /nov/i, abbr: 'NOV' },
  { re: /dec/i, abbr: 'DEC' },
];

/**
 * Parse listing date strings like "c. 9600 BCE", "15,000 BCE", "April 1912",
 * "2087 CE (Parallel)", "1953 CE (?)", or "1990" into structured chronometer values.
 */
export function parseDestinationTime(rawDate: string | null | undefined): ParsedDestinationTime {
  const cleaned = (rawDate || '2050 CE').trim();
  const lower = cleaned.toLowerCase();
  const isBCE = lower.includes('bce') || lower.includes('bc');

  const numMatch = cleaned.match(/(\d[\d,]*)/);
  const numericYear = numMatch ? parseInt(numMatch[1].replace(/,/g, ''), 10) : 2050;
  const signedYear = isBCE ? -numericYear : numericYear;

  let monthLabel = 'OCT';
  for (const m of MONTH_PATTERNS) {
    if (m.re.test(cleaned)) {
      monthLabel = m.abbr;
      break;
    }
  }
  if (!MONTH_PATTERNS.some((m) => m.re.test(cleaned))) {
    // Deterministic month derived from year so each era feels distinct
    monthLabel = MONTH_ABBRS[Math.abs(numericYear) % MONTH_ABBRS.length];
  }

  const dayNum = ((Math.abs(numericYear) * 7) % 26) + 2;
  const dayLabel = String(dayNum).padStart(2, '0');

  return {
    displayLabel: cleaned,
    numericYear,
    isBCE,
    monthLabel,
    dayLabel,
    signedYear,
  };
}

/**
 * Format an interpolated signed year cleanly (e.g. -9600 -> "9600 BCE", 2050 -> "2050 CE")
 */
export function formatSignedYear(signedYear: number): string {
  const rounded = Math.round(signedYear);
  if (rounded < 0) {
    return `${Math.abs(rounded).toLocaleString()} BCE`;
  }
  if (rounded === 0) return '1 CE';
  return `${rounded} CE`;
}
