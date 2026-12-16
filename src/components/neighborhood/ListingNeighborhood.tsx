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
  ['bdf429ac-9274-44e1-9986-b43dcffe87e9', 'agra'],
  ['0580d737-156f-49ea-abcb-621797f493cf', 'titanic'],
  ['a7c3e8f1-5b2d-4a9e-8c6f-3d1e7b4a2c5f', 'tokyo'],
  ['a1b2c3d4-e5f6-7890-abcd-777777777777', 'area'],
  ['a1b2c3d4-e5f6-7890-abcd-888888888888', 'lascaux'],
  [MANHATTAN_LOFT_ID, 'nyc'],
  ['10b2efa4-819b-4a10-99a0-1f5dc580b080', 'mars'],
  ['mock-2', 'mars'], // Mars demo when Supabase is unavailable.
]);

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
