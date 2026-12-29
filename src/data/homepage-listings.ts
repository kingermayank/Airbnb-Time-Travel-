import { stayCards, stays, stayKeys, imagePath } from './stays/catalog';
import { MANHATTAN_LOFT_ID, loftCard } from './manhattan-loft';
import { galleries, NILE_DATE } from './listing-galleries';
import type { ListingCard } from '../types/database';

const frequentlyRevisited = new Set([
  'Crystal Villa, Atlantis',
  'Floating Mountain Bungalow, Pandora',
  'Lunar Hilton Penthouse, Moon',
  'Mars Colony Pod, Olympus Mons',
  'Neo-Showa Capsule Pod, Parallel Tokyo',
]);

type ListingSnapshot = Omit<ListingCard, 'isGuestFavorite'> & {
  host: { name: string; portrait: string };
};

const listingSnapshot = [
  {
    id: galleries.atlantis.id,
    title: 'Crystal Villa, Atlantis',
    host: { name: 'Lord Poseidon', portrait: '/images/hosts/poseidon.webp' },
    image: galleries.atlantis.cover.thumbnail_image,
    rating: '4.45',
    date: 'c. 9600 BCE',
    theme: 'myth',
    era: 'origins',
  },
  {
    id: MANHATTAN_LOFT_ID,
    ...loftCard,
    host: { name: 'Monica Geller', portrait: '/images/hosts/monica.webp' },
    rating: '4.57',
    theme: 'grandeur',
    era: 'recent-past',
  },
  {
    id: galleries.alexander.id,
    title: "Alexander's Campaign Tent, Persia",
    host: { name: 'Alexander the Great', portrait: '/images/hosts/alexander.webp' },
    image: galleries.alexander.cover.thumbnail_image,
    rating: '4.17',
    date: '330 BCE',
    theme: 'conflict',
    era: 'classical',
  },
  {
    id: galleries.agra.id,
    title: "Shah Jahan's Marble Suite, Agra",
    host: { name: 'Emperor Shah Jahan', portrait: '/images/hosts/shah-jahan.webp' },
    image: galleries.agra.cover.thumbnail_image,
    rating: '4.48',
    date: '1650 CE',
    theme: 'grandeur',
    era: 'classical',
  },
  {
    id: galleries.mars.id,
    title: 'Mars Colony Pod, Olympus Mons',
    host: { name: 'Elon Musk', portrait: '/images/hosts/elon.webp' },
    image: galleries.mars.cover.thumbnail_image,
    rating: '4.83',
    date: '2050 CE',
    theme: 'sci-fi',
    era: 'future',
  },
  {
    id: galleries.titanic.id,
    title: 'First-Class Suite, RMS Titanic',
    host: { name: 'Captain Edward Smith', portrait: '/images/hosts/edward.webp' },
    image: galleries.titanic.cover.thumbnail_image,
    rating: '4.57',
    date: 'April 1912',
    theme: 'grandeur',
    era: 'recent-past',
  },
  {
    id: galleries.pandora.id,
    title: 'Floating Mountain Bungalow, Pandora',
    host: { name: "Neytiri te Tskaha Mo'at'ite", portrait: '/images/hosts/neytiri.webp' },
    image: galleries.pandora.cover.thumbnail_image,
    rating: '4.25',
    date: '2154 CE',
    theme: 'myth',
    era: 'future',
  },
  {
    id: galleries.nile.id,
    title: 'Nile Villa, Ancient Egypt',
    host: { name: 'Imhotep', portrait: '/images/hosts/imhotep.webp' },
    image: galleries.nile.cover.thumbnail_image,
    rating: '4.45',
    date: NILE_DATE,
    theme: 'grandeur',
    era: 'classical',
  },
  {
    id: galleries.lunar.id,
    title: 'Lunar Hilton Penthouse, Moon',
    host: { name: 'Charlotte Hilton-Musk VIII', portrait: '/images/hosts/charlotte.webp' },
    image: galleries.lunar.cover.thumbnail_image,
    rating: '4.76',
    date: '2156 CE',
    theme: 'sci-fi',
    era: 'future',
  },
  {
    id: galleries.tokyo.id,
    title: 'Neo-Showa Capsule Pod, Parallel Tokyo',
    host: { name: 'Tanaka-san', portrait: '/images/hosts/tanaka.webp' },
    image: galleries.tokyo.cover.thumbnail_image,
    rating: '4.8',
    date: '2087 CE (Parallel)',
    theme: 'sci-fi',
    era: 'future',
  },
  {
    id: galleries.area51.id,
    title: 'Classified Barracks, Area 51',
    host: { name: '[REDACTED]', portrait: '/images/hosts/redacted.webp' },
    image: galleries.area51.cover.thumbnail_image,
    rating: '4.5',
    date: '1962 CE',
    theme: 'classified',
    era: 'recent-past',
  },
  {
    id: galleries.bermuda.id,
    title: 'Research Platform, Bermuda Triangle',
    host: { name: '[Signal Lost]', portrait: '/images/hosts/signal-lost.webp' },
    image: galleries.bermuda.cover.thumbnail_image,
    rating: '4.58',
    date: '1953 CE (?)',
    theme: 'classified',
    era: 'recent-past',
  },
  {
    id: galleries.federation.id,
    title: 'Federation Ambassador Suite, Earth',
    host: { name: 'Admiral Chen', portrait: '/images/hosts/chen.webp' },
    image: galleries.federation.cover.thumbnail_image,
    rating: '4.48',
    date: '2364 CE',
    theme: 'sci-fi',
    era: 'future',
  },
  {
    id: galleries.lascaux.id,
    title: 'Cave Dwelling, Lascaux',
    host: { name: 'Grok of the River Clan', portrait: '/images/hosts/grok.webp' },
    image: galleries.lascaux.cover.thumbnail_image,
    rating: '4.66',
    date: '15,000 BCE',
    theme: 'myth',
    era: 'origins',
  },
  {
    id: galleries.berlin.id,
    title: 'Resistance Safehouse Loft, Berlin',
    host: { name: 'Hans & Sophie Hoffmann', portrait: '/images/hosts/hans-and-sophie.webp' },
    image: galleries.berlin.cover.thumbnail_image,
    rating: '4.5',
    date: '1944',
    theme: 'conflict',
    era: 'recent-past',
  },
] satisfies ListingSnapshot[];

export const HOSTS_BY_LISTING_ID = new Map(listingSnapshot.map(({ id, host }) => [id, host]));

for (const key of stayKeys) {
  HOSTS_BY_LISTING_ID.set(stays[key].id, {
    name: stays[key].host.name,
    portrait: imagePath(key, 'host'),
  });
}

export const HOMEPAGE_LISTINGS: ListingCard[] = [
  ...listingSnapshot.map(({ host, ...listing }) => ({
    ...listing,
    isGuestFavorite: frequentlyRevisited.has(listing.title),
  })),
  ...stayCards,
];
