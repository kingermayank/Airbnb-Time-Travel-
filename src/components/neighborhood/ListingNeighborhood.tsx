import { stays, stayKeys } from '../../data/stays/catalog';
import { useEffect, useRef, useState } from 'react';
import { galleries } from '../../data/listing-galleries';
import { MANHATTAN_LOFT_ID } from '../../data/manhattan-loft';
import type { MapId } from './places';

const maps = new Map<string, MapId>([
  [galleries.pandora.id, 'pandora'],
  [galleries.lunar.id, 'moon'],
  [galleries.nile.id, 'nile'],
  [galleries.federation.id, 'bay'],
  [galleries.atlantis.id, 'atlantis'],
  [galleries.bermuda.id, 'bermuda'],
  [galleries.alexander.id, 'persia'],
  [galleries.berlin.id, 'berlin'],
  [galleries.agra.id, 'agra'],
  [galleries.titanic.id, 'titanic'],
  [galleries.tokyo.id, 'tokyo'],
  [galleries.area51.id, 'area'],
  [galleries.lascaux.id, 'lascaux'],
  [MANHATTAN_LOFT_ID, 'nyc'],
  [galleries.mars.id, 'mars'],
  ['mock-2', 'mars'], // Mars demo when Supabase is unavailable.
]);
for (const key of stayKeys) maps.set(stays[key].id, key);

export function ListingNeighborhood({ listingId, cover }: { listingId: string; cover: string }) {
  const id = maps.get(listingId);
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const target = host.current;
    if (!id || !target) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load(container: HTMLDivElement, key: MapId) {
      try {
        const { mountMap } = await import('./map');
        if (signal.aborted) return;
        await mountMap(container, key, signal, cover);
        if (!signal.aborted) setState('ready');
      } catch {
        if (!signal.aborted) setState('error');
      }
    }
    const observer = new IntersectionObserver(
      entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        void load(target, id);
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [id, cover]);

  if (!id || state === 'error') return null;
  return (
    <div
      id="listing-neighborhood"
      ref={host}
      aria-busy={state === 'loading'}
      style={{
        borderTop: '1px solid #EBEBEB',
        minHeight: state === 'loading' ? 'clamp(490px, 50vw, 620px)' : undefined,
      }}
    />
  );
}
