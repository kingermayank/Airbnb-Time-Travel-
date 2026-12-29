import { galleries } from './listing-galleries';
import { stays } from './stays/catalog';

// Keep the subject clear of the carousel arrows when the landscape cover is cropped.
const positions: Record<string, string> = {
  [stays.cone.id]: '16% 28%',
  [stays.rosebud.id]: 'left 15%',
  [stays.maclarens.id]: '15% 28%',
  [stays.overlook.id]: '25% center',
  [stays.hawkins.id]: 'center 15%',
  [stays.paradise.id]: '35% top',
  [stays.zubrowka.id]: 'center 20%',
  [galleries.nile.id]: '92% center',
  [galleries.pandora.id]: '78% center',
};

export function coverPosition(listingId: string) {
  return positions[listingId] ?? 'center';
}
