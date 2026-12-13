import { useId, useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { INSURANCE_FEE_USD, usdToBtc } from '../../lib/booking-pricing';
import { enableBookingSounds, playReturnChord } from '../../lib/booking-sounds';
import './ExtractionCover.css';

// The first 23 renders are a single glide. The last render has the exact
// same resting pose with the glass in place, so only the shelter fades in.
const landingFrame = 22;
const landingMs = 490;
const shelterMs = 340;
const duration = landingMs + shelterMs;

function ButterflyGarden({ checked, quiet }: { checked: boolean; quiet: boolean }) {
  const scene = useRef<HTMLSpanElement>(null);
  const playhead = useRef(checked ? duration : 0);
  const landed = useRef(checked);

  useLayoutEffect(() => {
    const el = scene.current;
    if (!el) return;
    const end = checked ? duration : 0;
    const start = playhead.current;
    const startedAt = performance.now();
    let id = 0;
    let previousFrame = -1;
    const paint = (time: number) => {
      const elapsed = Math.max(0, time - startedAt);
      const next = quiet
        ? end
        : checked
          ? Math.min(end, start + elapsed)
          : Math.max(0, start - elapsed);
      playhead.current = next;

      const frame = Math.min(landingFrame, Math.round((landingFrame * next) / landingMs));
      if (frame !== previousFrame) {
        el.style.backgroundPosition =
          (frame % 6) * 20 + '% ' + (Math.floor(frame / 6) * 100) / 3 + '%';
        previousFrame = frame;
      }
      const t = Math.max(0, (next - landingMs) / shelterMs);
      el.style.setProperty('--shelter', String(t * t * (3 - 2 * t)));

      // Interruptions reverse in place. Re-arm the sound only after lift-off.
      if (next < landingMs / 2) landed.current = false;
      if (checked && !landed.current && next >= landingMs) {
        landed.current = true;
        if (!quiet && next < landingMs + 100) playReturnChord();
      }
      if (next !== end) id = requestAnimationFrame(paint);
    };
    paint(startedAt);
    return () => cancelAnimationFrame(id);
  }, [checked, quiet]);

  return (
    <span className="cover-art" ref={scene}>
      <span className="cover-shelter" />
    </span>
  );
}

export function ExtractionCover({
  checked,
  onChange,
  symbol,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  symbol: string;
}) {
  const quiet = !!useReducedMotion();
  const control = useId();
  return (
    <div className="extraction-cover">
      <div className="cover-action">
        <input
          id={control}
          aria-describedby={control + '-summary'}
          type="checkbox"
          checked={checked}
          onChange={event => {
            if (!quiet && event.currentTarget.checked) enableBookingSounds();
            onChange(event.currentTarget.checked);
          }}
        />
        <label className="cover-text" htmlFor={control}>
          <span className="cover-title">Add emergency extraction insurance?</span>
          <span className="cover-choice">
            <span className="cover-check" aria-hidden="true">
              <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
                <path
                  d="M3.8 10l4.1 4.2 8.4-8.5"
                  stroke="white"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1"
                />
              </svg>
            </span>
            <span>
              Yes, add peace of mind{' '}
              <span className="cover-fee">
                for {symbol}
                {usdToBtc(INSURANCE_FEE_USD)}
              </span>
              .
            </span>
          </span>
        </label>
        <label className="cover-island" htmlFor={control} aria-hidden="true">
          <ButterflyGarden checked={checked} quiet={quiet} />
        </label>
        <p className="cover-summary" id={control + '-summary'}>
          Covers paradoxes, hostile timelines, and butterfly effects.
        </p>
      </div>
      <p className="cover-detail">
        If you go out of range or disrupt the timeline, we’ll automatically bring you home safely.
        Includes a medical bio-scan, memory stabilization, and priority return support.
      </p>
    </div>
  );
}
