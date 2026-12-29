import type { ListingDetails } from '../../types/database';
import { stays, imagePath, type StayKey } from './catalog';
import { guides } from './guides';

type Guest = [name: string, city: string, era: string, review: string];
type Feature = { title: string; description: string };

export type Guide = {
  room: string;
  beds: string;
  capacity: number;
  bedCount: number;
  photos: [string, string, string, string, string, string?, string?];
  sleepSummary?: string;
  bedrooms?: number;
  baths?: number;
  supplies?: [string, string, string];
  bio: string;
  description: string;
  features: [Feature, Feature, Feature];
  amenities: string[];
  rules: string[];
  safety: string[];
  cancel: string;
  guests: [Guest, Guest, Guest, Guest];
};

const slots = ['cover', 'bedroom', 'space', 'bath', 'extra', 'detail', 'view'] as const;
const created = '2026-12-01T00:00:00Z';
const timestamps = { created_at: created, updated_at: created };

export function stayDetails(key: StayKey): ListingDetails {
  const { id, title, date, location, price, property, rating, host, era, theme, favorite } =
    stays[key];
  const guide = guides[key];
  const hostId = id.replace(/^96fd6ee1/, '18bf8e20');
  const image = (slot: string) => imagePath(key, slot);
  const amenities = [
    ...guide.amenities,
    ...(guide.supplies ?? ['Fresh bed linen', 'Spare pillows', 'First aid kit']),
  ];
  return {
    ...timestamps,
    id,
    title,
    date,
    theme,
    era,
    main_image: image('cover'),
    thumbnail_image: image('home'),
    host_id: hostId,
    hosts: {
      ...timestamps,
      id: hostId,
      name: host.name,
      profile_picture_url: image('host'),
      join_date: '2025-01-01',
      is_identity_verified: true,
      is_superhost: favorite,
      total_reviews: host.reviews,
      response_rate: null,
      response_time: null,
      description: guide.bio,
    },
    property_type: property,
    guest_capacity: guide.capacity,
    bedrooms: guide.bedrooms ?? 1,
    accommodation_summary: guide.sleepSummary,
    beds: guide.bedCount,
    baths: guide.baths ?? 1,
    price_per_night: price,
    price_display: '$' + price + ' for 1 night',
    overall_rating: rating,
    total_reviews: guide.guests.length,
    is_guest_favorite: favorite,
    location_description: location,
    short_description: guide.description.split('\n')[0],
    full_description: guide.description,
    key_features: guide.features,
    cancellation_policy: guide.cancel,
    weekly_discount_percent: 10,
    cleaning_fee: Math.round(price * 0.08),
    service_fee_percent: 12,
    occupancy_tax_percent: 8,
    sleeping_arrangements: [{ room: guide.room, beds: guide.beds, image_url: image('bedroom') }],
    things_to_know: {
      house_rules: guide.rules,
      safety_and_property: guide.safety.map(item => ({ item })),
      cancellation_highlight: guide.cancel,
    },
    listing_images: slots.slice(0, guide.photos.length).map((slot, i) => ({
      id: id + '-' + slot,
      listing_id: id,
      image_url: image(slot),
      image_order: i + 1,
      caption: guide.photos[i] ?? null,
      created_at: created,
    })),
    amenities: amenities.map((name, i) => ({
      id: id + '-amenity-' + i,
      name,
      icon_url: null,
      created_at: created,
    })),
    reviews: guide.guests.map(([reviewer_name, reviewer_city, reviewer_era, comment], i) => ({
      id: id + '-review-' + i,
      listing_id: id,
      reviewer_name,
      reviewer_city,
      reviewer_era,
      comment,
      reviewer_avatar_url: image('guest-' + (i + 1)),
      review_date: '2026-' + String(12 - i).padStart(2, '0') + '-01',
      rating_overall: null,
      created_at: created,
    })),
  };
}
