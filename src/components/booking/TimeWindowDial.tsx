import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { ChevronDown, Clock3 } from 'lucide-react';
import { Popover } from 'radix-ui';
import { playDialClick } from '../../lib/booking-sounds';
import { TIME_WINDOWS, type TimeWindow } from '../../lib/booking-pricing';
import './TimeWindowDial.css';

const limit = 126;
const step = (limit * 2) / (TIME_WINDOWS.length - 1);
const angleAt = (index: number) => index * step - limit;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

interface DialProps {
  value: TimeWindow;
  onChange: (choice: TimeWindow) => void;
  price: string;
}

function Fare({ price }: { price: string }) {
  return <span className="time-fare">₿{price}</span>;
}

const ticks = Array.from({ length: 61 }, (_, i) => (
  <path
    key={i}
    d={i % 20 === 0 ? 'M0 -105v14' : i % 5 === 0 ? 'M0 -102v10' : 'M0 -99v6'}
    transform={'rotate(' + ((i / 20) * step - limit) + ')'}
    stroke={i % 20 === 0 ? '#535257' : i % 5 === 0 ? '#93939a' : '#c0c0c5'}
    strokeWidth={i % 20 === 0 ? 2.5 : 1.35}
    strokeLinecap="round"
  />
));

function TimeDialFace({ value, onChange }: Omit<DialProps, 'price'>) {
  const index = TIME_WINDOWS.findIndex(choice => choice.multiplier === value.multiplier);
  const pointer = useMotionValue(angleAt(index));
  const selected = useRef(index);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    start: number;
    moved: boolean;
    angle: number;
    radius: number;
  } | null>(null);
  const reduce = useReducedMotion();
  const [amount, unit] = value.label.split(' ');
  const [direction, setDirection] = useState(0);

  function choose(i: number) {
    if (i === selected.current) return;
    setDirection(Math.sign(i - selected.current));
    selected.current = i;
    playDialClick(i);
    onChange(TIME_WINDOWS[i]);
  }
  function snap(i: number, flick = false) {
    choose(i);
    const end = angleAt(i);
    if (reduce) pointer.jump(end);
    else if (flick)
      animate(pointer, end, {
        type: 'spring',
        stiffness: 610,
        damping: 37,
        mass: 0.9,
        velocity: clamp(pointer.getVelocity(), -430, 430),
      });
    else animate(pointer, end, { duration: 0.26, ease: [0.18, 0.86, 0.24, 1] });
  }
  // In the blank wedge under the dial, keep the nearest end stop latched.
  function track(e: ReactPointerEvent<HTMLDivElement>) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) < g.radius * 0.24) return;
    const raw = (Math.atan2(dx, -dy) * 180) / Math.PI;
    if (Math.abs(raw) > limit && Math.abs(raw - g.angle) > 180) return;
    const a = clamp(raw, -limit, limit);
    if (!g.moved && Math.abs(a - g.angle) < 1.5) return;
    if (!g.moved) pointer.stop();
    g.moved = true;
    g.angle = a;
    const i = Math.round((a + limit) / step);
    // A small dead band keeps the mechanism quiet on a boundary.
    if (Math.abs(a - angleAt(selected.current)) > step / 2 + 2) choose(i);
    pointer.set(reduce ? angleAt(selected.current) : a + (raw - a) * 0.12);
  }
  function start(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary || drag.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (Math.hypot(dx, dy) < box.width * 0.12) return;
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
    const i = clamp(Math.round((angle + limit) / step), 0, TIME_WINDOWS.length - 1);
    drag.current = {
      id: e.pointerId,
      x,
      y,
      radius: box.width / 2,
      angle,
      start: selected.current,
      moved: false,
    };
    if (Math.abs(angle) <= limit + 16) snap(i);
  }
  function finish(e: ReactPointerEvent<HTMLDivElement>, cancel = false) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    if (cancel || g.moved) snap(cancel ? g.start : selected.current, g.moved && !cancel);
  }

  return (
    <div
      className="time-wheel"
      role="slider"
      tabIndex={0}
      aria-label="Duration of stay"
      aria-valuemin={1}
      aria-valuemax={TIME_WINDOWS.length}
      aria-valuenow={index + 1}
      aria-valuetext={value.label}
      onPointerDown={start}
      onPointerMove={track}
      onPointerUp={e => finish(e)}
      onPointerCancel={e => finish(e, true)}
      onLostPointerCapture={e => finish(e)}
      onKeyDown={e => {
        if (drag.current) return;
        const actions: Record<string, number> = {
          ArrowRight: index + 1,
          ArrowUp: index + 1,
          ArrowLeft: index - 1,
          ArrowDown: index - 1,
          Home: 0,
          End: TIME_WINDOWS.length - 1,
        };
        if (!Object.prototype.hasOwnProperty.call(actions, e.key)) return;
        e.preventDefault();
        snap(clamp(actions[e.key], 0, TIME_WINDOWS.length - 1));
      }}
    >
      <svg className="time-graduations" aria-hidden="true" viewBox="-140 -140 280 280" fill="none">
        {ticks}
        {TIME_WINDOWS.map((w, i) => {
          const theta = (angleAt(i) * Math.PI) / 180;
          return (
            <text
              key={w.label}
              x={122 * Math.sin(theta)}
              y={-122 * Math.cos(theta) + 5}
              textAnchor="middle"
              className={index === i ? 'time-mark-selected' : ''}
            >
              {w.label.replace(/ (.).*/, '$1')}
            </text>
          );
        })}
      </svg>
      <span className="time-rim" aria-hidden="true">
        <motion.span className="time-grip" style={{ rotate: pointer }} />
        <span className="time-face">
          <span className="time-digit">
            <span
              className="time-glyph"
              key={amount}
              data-amount={amount}
              data-direction={direction}
            >
              {amount}
            </span>
          </span>
          <span className="time-unit">{unit}</span>
        </span>
        <motion.span className="time-needle" style={{ rotate: pointer }} />
      </span>
    </div>
  );
}

export function TimeWindowDial({ compact = false, ...props }: DialProps & { compact?: boolean }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className={compact ? 'time-compact' : 'time-trigger'}
        aria-label={
          'Time window, ' + props.value.label + (compact ? ', base fare ₿' + props.price : '')
        }
      >
        {compact ? (
          <>
            <Fare price={props.price} /> <span>/ {props.value.label}</span>
          </>
        ) : (
          <>
            <span>
              <span className="time-eyebrow">Time window</span>
              {props.value.label}
            </span>
            <Clock3 size={17} strokeWidth={1.7} />
          </>
        )}
        <ChevronDown className="time-chevron" size={16} strokeWidth={2} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label="Time window"
          className="time-popover"
          side={compact ? 'top' : 'bottom'}
          align={compact ? 'start' : 'center'}
          collisionPadding={12}
          sideOffset={8}
          hideWhenDetached
        >
          <div className="time-help">Turn the dial or tap a duration</div>
          <TimeDialFace value={props.value} onChange={props.onChange} />
          <div className="time-actions">
            <span>
              <span className="time-eyebrow">Base fare</span>
              <Fare price={props.price} />
            </span>
            <Popover.Close className="time-done">Done</Popover.Close>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
