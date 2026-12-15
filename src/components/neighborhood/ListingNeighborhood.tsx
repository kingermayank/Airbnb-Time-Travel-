import { useEffect, useRef, useState } from 'react';
import { galleries } from '../../data/listing-galleries';
import { MANHATTAN_LOFT_ID } from '../../data/manhattan-loft';
import type { MapId } from './places';

const maps = new Map<string, MapId>([
  [galleries.pandora.id, 'pandora'],
  [galleries.lunar.id, 'moon'],
  [galleries.nile.id, 'nile'],
  [galleries.federation.id, 'bay'],
  [MANHATTAN_LOFT_ID, 'nyc'],
  ['10b2efa4-819b-4a10-99a0-1f5dc580b080', 'mars'],
  ['mock-2', 'mars'], // Mars demo when Supabase is unavailable.
]);

export function ListingNeighborhood({ listingId }: { listingId: string }) {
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
        await mountMap(container, key, signal);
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
  }, [id]);

  if (!id || state === 'error') return null;
  return (
    <div
      id="listing-neighborhood"
      ref={host}
      aria-busy={state === 'loading'}
      style={{
        borderTop: '1px solid #EBEBEB',
        minHeight: state === 'loading' ? 'min(790px, 90vh)' : undefined,
      }}
    />
  );
}
