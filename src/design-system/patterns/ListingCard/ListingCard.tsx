import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Text } from '../../foundations/Text';
import { Badge } from '../../foundations/Badge';
import { Icon } from '../../foundations/Icon';
import { Heart } from 'lucide-react';
import './ListingCard.css';

export interface ListingCardProps {
  id: string;
  image: string;
  imagePosition?: React.CSSProperties['objectPosition'];
  imageLoading?: 'eager' | 'lazy';
  imageFetchPriority?: 'high' | 'low' | 'auto';
  title: string;
  /** Optional year or era (e.g. "30 BC", "2187") shown with title. */
  year?: string;
  /** Optional; when omitted, price row is hidden (e.g. on homepage). */
  price?: string;
  rating?: string;
  date?: string;
  isGuestFavorite?: boolean;
  /** Initial liked state for the heart (e.g. for Storybook). */
  defaultLiked?: boolean;
  onClick?: () => void;
  imageLayoutId?: string;
  className?: string;
  style?: React.CSSProperties;
}

const HOVER_LIFT_PX = 2;
const HOVER_SCALE = 1.005;
const TILT_MAX_DEG = 1.5;
const SPECULAR_OPACITY = 0.5;

const cardWrapperStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-12)',
  cursor: 'pointer',
  transition: 'transform 0.2s ease',
  width: '100%',
};

/* Min 44px tap target for touch/a11y. Pushed tight into top-right corner to mirror badge placement. */
const heartButtonStyle: React.CSSProperties = {
  position: 'absolute',
  top: 0,
  right: 0,
  minWidth: 44,
  minHeight: 44,
  padding: 10,
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  zIndex: 2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const badgeWrapperStyle: React.CSSProperties = {
  position: 'absolute',
  top: 'var(--ds-listing-card-badge-inset-top)',
  left: 'var(--ds-listing-card-badge-inset-left)',
  zIndex: 2,
};

const infoStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-4)',
  paddingLeft: 'var(--ds-spacing-4)',
};

const priceRowStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  gap: 'var(--ds-spacing-4)',
};

export function ListingCard({
  id,
  image,
  imagePosition,
  imageLoading = 'lazy',
  imageFetchPriority = 'auto',
  title,
  year,
  price,
  rating,
  date,
  isGuestFavorite,
  defaultLiked = false,
  onClick,
  imageLayoutId,
  className,
  style,
}: ListingCardProps) {
  const [isLiked, setIsLiked] = useState(defaultLiked);
  const [isHoveringImage, setIsHoveringImage] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrame = useRef(0);
  const targetRef = useRef({ x: 0, y: 0, px: 50, py: 50, hover: 0 });
  const currentRef = useRef({ x: 0, y: 0, px: 50, py: 50, hover: 0 });

  const supportsHover =
    typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)').matches;
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const enableCursorEffects = supportsHover && !prefersReducedMotion;

  const applyPointerStyles = useCallback(() => {
    const el = imageContainerRef.current;
    if (!el) return;
    const current = currentRef.current;
    const hoverProgress = current.hover;
    const translateY = -HOVER_LIFT_PX * hoverProgress;
    const scale = 1 + (HOVER_SCALE - 1) * hoverProgress;
    const rotateX = -current.y * TILT_MAX_DEG * hoverProgress;
    const rotateY = current.x * TILT_MAX_DEG * hoverProgress;
    el.style.transform = hoverProgress === 0 ? 'none' :
      `perspective(920px) translateY(${translateY.toFixed(3)}px) scale(${scale.toFixed(4)}) rotateX(${rotateX.toFixed(3)}deg) rotateY(${rotateY.toFixed(3)}deg)`;
    el.style.setProperty('--ds-listing-highlight-x', `${current.px.toFixed(2)}%`);
    el.style.setProperty('--ds-listing-highlight-y', `${current.py.toFixed(2)}%`);
    el.style.setProperty('--ds-listing-highlight-opacity', `${(SPECULAR_OPACITY * hoverProgress).toFixed(3)}`);
  }, []);

  const animatePointer = useCallback((now: number) => {
    // Keep the response consistent on 60 Hz and high-refresh displays.
    const elapsed = Math.max(0, now - lastFrame.current);
    lastFrame.current = now;
    const blend = 1 - Math.exp(-elapsed / 55);
    const target = targetRef.current;
    const current = currentRef.current;
    current.x += (target.x - current.x) * blend;
    current.y += (target.y - current.y) * blend;
    current.px += (target.px - current.px) * blend;
    current.py += (target.py - current.py) * blend;
    current.hover += (target.hover - current.hover) * blend;

    const isSettled =
      Math.abs(target.x - current.x) < 0.001 &&
      Math.abs(target.y - current.y) < 0.001 &&
      Math.abs(target.px - current.px) < 0.01 &&
      Math.abs(target.py - current.py) < 0.01 &&
      Math.abs(target.hover - current.hover) < 0.001;
    if (isSettled) Object.assign(current, target);
    applyPointerStyles();
    if (!isSettled) {
      rafRef.current = window.requestAnimationFrame(animatePointer);
      return;
    }
    rafRef.current = null;
  }, [applyPointerStyles]);

  const queuePointerAnimation = useCallback(() => {
    if (rafRef.current == null) {
      lastFrame.current = performance.now();
      rafRef.current = window.requestAnimationFrame(animatePointer);
    }
  }, [animatePointer]);

  const syncPointerTarget = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const relativeX = e.clientX - rect.left;
    const relativeY = e.clientY - rect.top;
    const normX = Math.max(-1, Math.min(1, (relativeX - cx) / cx));
    const normY = Math.max(-1, Math.min(1, (relativeY - cy) / cy));
    const percentX = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    const percentY = Math.max(0, Math.min(100, (relativeY / rect.height) * 100));
    targetRef.current.x = normX;
    targetRef.current.y = normY;
    targetRef.current.px = percentX;
    targetRef.current.py = percentY;
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleHeartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked((prev) => !prev);
  };

  const imageContainerDynamicStyle: React.CSSProperties = {
    height: 248,
    borderRadius: 'calc(var(--ds-radius-lg) + 4px)',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#f3f3f3',
    transition: enableCursorEffects ? 'box-shadow 0.18s ease-out' : 'none',
    boxShadow: isHoveringImage
      ? '0 16px 34px rgba(0,0,0,0.13), 0 6px 16px rgba(0,0,0,0.08)'
      : '0 4px 12px rgba(0,0,0,0.04)',
    ['--ds-listing-highlight-x' as string]: '50%',
    ['--ds-listing-highlight-y' as string]: '50%',
    ['--ds-listing-highlight-opacity' as string]: '0',
  };

  return (
    <div
      className={[
        'ds-listing-card',
        isHoveringImage ? 'ds-listing-card--hovering' : '',
        className ?? '',
      ].filter(Boolean).join(' ')}
      style={{ ...cardWrapperStyle, ...style }}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && e.key === 'Enter') onClick?.();
      }}
      role="button"
      tabIndex={0}
    >
      <div
        ref={imageContainerRef}
        className="ds-listing-card-image-shell"
        style={imageContainerDynamicStyle}
        onMouseEnter={(e) => {
          if (!enableCursorEffects) return;
          setIsHoveringImage(true);
          targetRef.current.hover = 1;
          syncPointerTarget(e);
          queuePointerAnimation();
        }}
        onMouseMove={(e) => {
          if (!enableCursorEffects) return;
          syncPointerTarget(e);
          queuePointerAnimation();
        }}
        onMouseLeave={() => {
          setIsHoveringImage(false);
          if (!enableCursorEffects) return;
          targetRef.current.x = 0;
          targetRef.current.y = 0;
          targetRef.current.px = 50;
          targetRef.current.py = 50;
          targetRef.current.hover = 0;
          queuePointerAnimation();
        }}
      >
        <motion.img
          src={image}
          alt={title}
          loading={imageLoading}
          fetchPriority={imageFetchPriority}
          layoutId={imageLayoutId}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: imagePosition,
          }}
        />
        <div
          className="ds-listing-card-specular-highlight"
          aria-hidden
        />
        {isGuestFavorite && (
          <div style={badgeWrapperStyle}>
            <Badge fontWeight={500}>Frequently revisited</Badge>
          </div>
        )}
        <button
          type="button"
          className={`ds-listing-card-heart-btn${isLiked ? ' is-liked' : ''}`}
          style={heartButtonStyle}
          onPointerDownCapture={(e) => e.stopPropagation()}
          onClick={handleHeartClick}
          aria-label={isLiked ? 'Remove from favorites' : 'Add to favorites'}
        >
          <span className="ds-listing-card-heart-ripple" aria-hidden />
          <Icon size="md" color="white" className="ds-listing-card-heart-icon">
            <Heart
              size={24}
              fill={isLiked ? 'var(--ds-accent)' : 'var(--ds-heart-interior-unfilled)'}
              stroke={isLiked ? 'var(--ds-accent)' : 'currentColor'}
              strokeWidth={2}
            />
          </Icon>
        </button>
      </div>
      <div
        style={{
          ...infoStyle,
          transform: isHoveringImage ? 'translateY(-2px)' : 'translateY(0)',
          transition: 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <Text
          variant="body"
          weight="medium"
          color="primary"
          style={{
            fontWeight: 500,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {title}
        </Text>
        <div style={priceRowStyle}>
          {[price, year != null && year !== '' ? year : null, rating != null ? `★ ${rating}` : null]
            .filter(Boolean)
            .map((segment, index) => (
              <React.Fragment key={index}>
                {index > 0 && (
                  <Text variant="bodySmall" color="secondary" style={{ fontWeight: 800 }}>
                    ·
                  </Text>
                )}
                <Text
                  variant="bodySmall"
                  color={index === 0 && price != null ? 'primary' : 'secondary'}
                  weight={index === 0 ? 'medium' : undefined}
                >
                  {segment}
                </Text>
              </React.Fragment>
            ))}
        </div>
      </div>
    </div>
  );
}
