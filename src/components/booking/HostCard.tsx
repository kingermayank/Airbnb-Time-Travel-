import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Star } from 'lucide-react';
import { HOSTS_BY_LISTING_ID } from '../../data/homepage-listings';
import { getHostDisplayName } from '../../lib/host-display-name';
import { formatEraAppropriateDuration } from '../../lib/era-time-measurements';
import type { Host, ListingDetails } from '../../types/database';
import './HostCard.css';

function personality(title: string) {
  if (/area 51/i.test(title)) return 'classified';
  if (/bermuda triangle/i.test(title)) return 'bermuda';
  if (/atlantis/i.test(title)) return 'atlantis';
  return undefined;
}

const surprises = {
  classified: ['Request clearance', 'The code resolves to 1947. Access denied.'],
  bermuda: ['Check the signal', 'Time runs backwards, hits infinity and loses the signal.'],
  atlantis: ['Release bubbles', 'Three little bubbles rise from the portrait and pop.'],
};

function HostYears({
  count,
  kind,
  playing,
}: {
  count: string;
  kind: ReturnType<typeof personality>;
  playing: boolean;
}) {
  if (!playing || kind === 'atlantis') return <>{count}</>;
  return (
    <>
      <span className="host-fixed">{count}</span>
      {kind === 'classified' ? (
        <span aria-hidden="true" className="host-clearance">
          <span className="host-cipher">{count}</span>
        </span>
      ) : (
        <span aria-hidden="true" className="host-timeline">
          <span>
            {[count, '1953', '−12', '00:00', '∞', count].map((n, i) => (
              <span key={i}>{n}</span>
            ))}
          </span>
        </span>
      )}
    </>
  );
}

const spring = { stiffness: 280, damping: 28 };

export function HostPortrait({
  listingId,
  host,
  size,
}: {
  listingId: string;
  host: Host;
  size: 56 | 96;
}) {
  const featured = HOSTS_BY_LISTING_ID.get(listingId);
  // A change of host must never inherit the previous occupant's portrait.
  const portrait = featured?.name === host.name ? featured.portrait : null;
  const [failed, setFailed] = useState<string[]>([]);
  const src = [portrait, host.profile_picture_url].find(url => url && !failed.includes(url));

  return (
    <div
      className="host-photo"
      style={{ width: size, height: size, fontSize: size === 56 ? 20 : 32 }}
    >
      {src ? (
        <img
          key={src}
          src={src}
          width={size}
          height={size}
          alt={host.name}
          onError={() => setFailed(urls => [...urls, src])}
        />
      ) : (
        host.name.charAt(0)
      )}
    </div>
  );
}

export function HostCard({
  listing,
  host,
  compact,
}: {
  listing: ListingDetails;
  host: Host;
  compact: boolean;
}) {
  const kind = personality(listing.title);
  const [playing, setPlaying] = useState(false);
  const hovering = useRef<number | undefined>(undefined);
  const reset = useRef<number | undefined>(undefined);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, spring);
  const rotateY = useSpring(y, spring);
  const duration = formatEraAppropriateDuration(host.join_date, listing);

  function play() {
    clearTimeout(hovering.current);
    if (playing || !kind) return;
    setPlaying(true);
    reset.current = window.setTimeout(() => setPlaying(false), reduce ? 800 : 1480);
  }
  useEffect(
    () => () => {
      clearTimeout(hovering.current);
      clearTimeout(reset.current);
    },
    []
  );

  return (
    <motion.div
      className="stay-host"
      data-kind={kind}
      data-compact={compact}
      data-playing={playing}
      style={reduce || compact ? undefined : { rotateX, rotateY, transformPerspective: 900 }}
      onPointerEnter={event => {
        if (kind && event.pointerType === 'mouse' && !reduce)
          hovering.current = window.setTimeout(play, 120);
      }}
      onPointerMove={event => {
        if (compact || reduce || event.pointerType !== 'mouse') return;
        const rect = event.currentTarget.getBoundingClientRect();
        x.set(-8 * ((event.clientY - rect.top) / rect.height - 0.5));
        y.set(10 * ((event.clientX - rect.left) / rect.width - 0.5));
      }}
      onPointerLeave={() => {
        clearTimeout(hovering.current);
        x.set(0);
        y.set(0);
      }}
    >
      <div className="host-id">
        <div className="host-portrait">
          <HostPortrait listingId={listing.id} host={host} size={96} />
          {playing && kind === 'atlantis' && (
            <span className="host-bubbles" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </div>
        <h3>{getHostDisplayName(host.name)}</h3>
        <span>Host</span>
      </div>
      <div className="host-stats">
        <div>
          <span>{host.total_reviews ?? 0}</span>Reviews
        </div>
        <div>
          <span>
            {listing.overall_rating?.toFixed(2) ?? '—'} <Star size={14} fill="#222" color="#222" />
          </span>
          Rating
        </div>
        <div>
          <span className="host-years">
            <HostYears kind={kind} count={duration.count} playing={playing} />
          </span>
          {duration.text}
        </div>
      </div>
      {kind && (
        <button
          type="button"
          className="host-surprise"
          onClick={play}
          aria-label={surprises[kind][0] + ' · ' + host.name}
        />
      )}
      {kind && (
        <span role="status" className="sr-only">
          {playing ? surprises[kind][1] : ''}
        </span>
      )}
    </motion.div>
  );
}
