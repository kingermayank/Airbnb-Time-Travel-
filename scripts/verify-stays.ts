// Run with npx tsx scripts/verify-stays.ts. No network or Supabase required.
import sharp from 'sharp';
import { galleryById, galleries } from '../src/data/listing-galleries';
import { MANHATTAN_LOFT_ID, apartmentImages } from '../src/data/manhattan-loft';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HOMEPAGE_LISTINGS } from '../src/data/homepage-listings';
import { findStay, stays, stayKeys } from '../src/data/stays/catalog';
import { stayDetails } from '../src/data/stays/details';
import { listingRooms, sleepingRooms } from '../src/data/sleeping-arrangements';
import { slugifyListingTitle } from '../src/lib/listing-slug';
import { hasDedicatedAmenityIcon } from '../src/lib/amenity-icons';
import { neighborhoods } from '../src/components/neighborhood/places';
import { getThemeLabel, getEraLabel } from '../src/lib/homepage-filters';

function unique(values: string[], label: string) {
  assert.equal(new Set(values).size, values.length, 'Repeated ' + label);
}
const cards = HOMEPAGE_LISTINGS;
assert.equal(cards.length, 60);
unique(
  cards.map(card => card.id),
  'ID'
);
unique(
  cards.map(card => slugifyListingTitle(card.title)),
  'slug'
);
unique(
  neighborhoods.map(world => world.id),
  'map'
);
assert.equal(neighborhoods.length, cards.length);
const originalReferences = ['Friends', 'Titanic', 'Avatar', 'Star Trek'];
unique(
  [...originalReferences, ...stayKeys.flatMap(key => stays[key].source ?? [])],
  'film or series'
);

const assets = new Set<string>();
function verifyImage(url: string | null | undefined) {
  assert.ok(url?.startsWith('/images/'), 'Missing local image ' + url);
  const file = readFileSync('public' + url);
  assert.equal(file.toString('ascii', 8, 12), 'WEBP', url);
  const digest = createHash('sha256').update(file).digest('hex');
  assert.ok(!assets.has(digest), 'Reused image ' + url);
  assets.add(digest);
}
let photos = 0;
for (const card of cards) {
  verifyImage(card.image);
  const key = findStay(card.id);
  const stay = key ? stayDetails(key) : undefined;
  const gallery = galleryById.get(card.id);
  const images =
    card.id === MANHATTAN_LOFT_ID
      ? apartmentImages('')
      : (stay?.listing_images ?? gallery?.images(''));
  assert.ok(images && images.length >= 5 && images.length <= 7, card.title);
  if (gallery) {
    assert.equal(images[0].image_url, gallery.cover.main_image);
    assert.equal(card.image, gallery.cover.thumbnail_image);
    const rooms = sleepingRooms({
      id: card.id,
      listing_images: images,
      sleeping_arrangements: listingRooms(card.id),
    });
    assert.ok(rooms[0]?.src && images.some(img => img.image_url === rooms[0].src), card.title);
  }
  for (const [i, img] of images.entries()) {
    assert.equal(img.listing_id, card.id);
    assert.equal(img.image_order, i + 1);
    assert.ok(img.caption, card.title);
    verifyImage(img.image_url);
    const { width, height } = await sharp('public' + img.image_url).metadata();
    assert.deepEqual([width, height], [1536, 1024], img.image_url);
    photos++;
  }
}
const demoMars = galleries.mars.images('', 'mock-2');
assert.equal(
  sleepingRooms({
    id: 'mock-2',
    listing_images: demoMars,
    sleeping_arrangements: listingRooms('mock-2'),
  })[0].src,
  demoMars[1].image_url
);
const reviewers: string[] = [];
for (const key of stayKeys) {
  const listing = stayDetails(key);
  assert.equal(findStay(listing.id), key);
  assert.equal(findStay(slugifyListingTitle(listing.title)), key);
  const card = cards.find(c => c.id === listing.id);
  assert.ok(card && getThemeLabel(card.theme) && getEraLabel(card.era), key);
  assert.equal(card.image, listing.thumbnail_image);
  verifyImage(listing.hosts?.profile_picture_url);
  assert.equal(listing.main_image, listing.listing_images[0].image_url);
  assert.ok([5, 7].includes(listing.listing_images.length), key);
  assert.equal(sleepingRooms(listing)[0].src, listing.listing_images[1].image_url, key);
  if (listing.baths === 0) assert.ok(listing.accommodation_summary);
  assert.equal(listing.reviews.length, 4);
  for (const review of listing.reviews) {
    assert.ok(review.comment && review.reviewer_city && review.reviewer_era);
    reviewers.push(review.reviewer_name);
    verifyImage(review.reviewer_avatar_url);
  }
  for (const amenity of listing.amenities)
    assert.ok(hasDedicatedAmenityIcon(amenity.name), amenity.name);
  assert.equal(listing.amenities.length, 12);
  verifyImage('/images/neighborhoods/satellite/' + key + '.webp');
  const area = neighborhoods.find(n => n.id === key);
  assert.ok(
    area && area.points.filter(p => !p.minZoom).length >= 3 && area.points.some(p => p.minZoom),
    key
  );
  for (const { x, y } of area.points)
    assert.ok(x >= 0 && y >= 0 && x <= 760 && y <= 760 / 1.5, key);
}
unique(reviewers, 'guest name');
console.log(
  `${cards.length} stays, ${neighborhoods.length} maps. Checked ${photos} gallery photos across all stays and ${reviewers.length} guests across ${stayKeys.length} new stays.`
);
