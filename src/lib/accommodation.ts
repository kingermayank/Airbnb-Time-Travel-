import type { ListingDetails } from '../types/database';

// Used on the property page and both share sheets. A wash bowl is not a bath.
export function accommodationSummary(listing: ListingDetails): string {
  if (listing.accommodation_summary) return listing.accommodation_summary;
  const count = (n: number | null, noun: string) =>
    n == null ? '' : n + ' ' + noun + (n === 1 ? '' : 's');
  return [
    count(listing.bedrooms, 'bedroom'),
    count(listing.beds, 'bed'),
    count(listing.baths, 'bath'),
  ]
    .filter(Boolean)
    .join(' · ');
}
