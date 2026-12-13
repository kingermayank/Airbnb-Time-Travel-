import { loftCard } from '../data/manhattan-loft';

export function slugifyListingTitle(title: string): string {
  // Keep existing shared links and checkout URLs valid after the title change.
  if (title === loftCard.title) return 'manhattan-loft-new-york';
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getListingPath(title: string): string {
  return `/listing/${slugifyListingTitle(title)}`;
}

