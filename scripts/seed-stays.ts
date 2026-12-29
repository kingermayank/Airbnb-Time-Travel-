/**
 * Print the transactional catalog seed. This script never connects to a database.
 * Run with npx tsx scripts/seed-stays.ts > stays.sql for the current WarpBnB schema.
 * Apply once before accepting bookings so bookings.listing_id has its parent row.
 */
import { stayKeys } from '../src/data/stays/catalog';
import { stayDetails } from '../src/data/stays/details';

const details = stayKeys.map(stayDetails);
const json = (value: unknown) => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";

function insert(table: string, rows: object[]) {
  const columns = Object.keys(rows[0]).join(', ');
  return `INSERT INTO public.${table} (${columns})
SELECT ${columns} FROM jsonb_populate_recordset(NULL::public.${table}, ${json(rows)})
ON CONFLICT (id) DO NOTHING;`;
}

// Stable UUIDs let the seed run more than once without duplicating media or reviews.
function childId(listing: string, group: 'photo' | 'review', index: number) {
  return (
    (group === 'photo' ? 'dafb23' : 'a04157') +
    String(index + 1).padStart(2, '0') +
    listing.slice(8)
  );
}

const listings = details.map(
  ({ hosts, listing_images, reviews, amenities, accommodation_summary, ...row }) => row
);
const images = details.flatMap(stay =>
  stay.listing_images.map((photo, i) => ({
    ...photo,
    id: childId(stay.id, 'photo', i),
  }))
);
const reviews = details.flatMap(stay =>
  stay.reviews.map((review, i) => ({
    ...review,
    id: childId(stay.id, 'review', i),
  }))
);
const links = details.flatMap(stay =>
  stay.amenities.map(({ name }) => ({ listing_id: stay.id, name }))
);

console.log(`-- WarpBnB. Add missing rows only. Existing listings and bookings are preserved.
BEGIN;
SET LOCAL standard_conforming_strings = on;
${insert(
  'hosts',
  details.map(stay => stay.hosts!)
)}
${insert('listings', listings)}
${insert('listing_images', images)}
${insert('reviews', reviews)}

INSERT INTO public.amenities (name)
SELECT DISTINCT name FROM jsonb_to_recordset(${json(links)}) AS seed(name text)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.listing_amenities (listing_id, amenity_id)
SELECT seed.listing_id, a.id FROM jsonb_to_recordset(${json(links)}) AS seed(listing_id uuid, name text)
JOIN public.amenities a ON a.name = seed.name
ON CONFLICT (listing_id, amenity_id) DO NOTHING;
COMMIT;`);
