import { useState } from 'react';
import { Bed } from 'lucide-react';
import { sleepingRooms } from '../data/sleeping-arrangements';
import type { ListingDetails } from '../types/database';
import './SleepingArrangements.css';

interface Props {
  listing: ListingDetails;
  images: string[];
  onPhotoClick: (index: number) => void;
}

export function SleepingArrangements({ listing, images, onPhotoClick }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const rooms = sleepingRooms(listing);
  if (!rooms.length) return null;

  // Never mix photo captions and icon cards, even if only some images load.
  const photos = rooms.flatMap(({ src, ...room }) =>
    src && !failed.includes(src) ? [{ ...room, src }] : []
  );

  return (
    <section className="sleep-section" aria-labelledby="sleep-title">
      <h3 id="sleep-title">Where you’ll sleep</h3>
      {photos.length ? (
        <div className="sleep-grid">
          {photos.map(({ room, beds, src, alt }) => {
            const index = images.indexOf(src);
            const photo = (
              <img
                src={src}
                alt={alt}
                loading="lazy"
                decoding="async"
                onError={() => setFailed(prev => [...prev, src])}
              />
            );
            return (
              <figure key={src}>
                {index >= 0 ? (
                  <button
                    type="button"
                    aria-label={'View photo of ' + room}
                    onClick={() => onPhotoClick(index)}
                  >
                    {photo}
                  </button>
                ) : (
                  photo
                )}
                <figcaption>
                  <h4>{room}</h4>
                  <p>{beds}</p>
                </figcaption>
              </figure>
            );
          })}
        </div>
      ) : (
        <div className="sleep-icons">
          {rooms.map(({ room, beds }, index) => (
            <div className="sleep-icon-card" key={room + index}>
              <Bed size={24} strokeWidth={1.5} aria-hidden="true" />
              <h4>{room}</h4>
              <p>{beds}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
