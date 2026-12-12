import { ArrivalBackdrop } from './ArrivalBackdrop';
import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useDeviceType } from '../hooks/use-mobile';
import { InteractiveVehicleCharm } from './warp/InteractiveVehicleCharm';
import type { TeleportationMethodId } from './warp/types';

export type BookingStatus = 'pending' | 'saved' | 'offline' | 'error';

interface BookingConfirmationProps {
  status?: BookingStatus;
  /** Keep the illustration until the full-screen WebGL renderer has released the GPU. */
  deferCharm?: boolean;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  location?: string;
  date?: string;
  guests?: string;
  price?: string;
  imageUrl?: string;
  onLogoClick?: () => void;
  /** Optional banner message (e.g. save-failed warning) shown above main content */
  topBanner?: React.ReactNode;
  sharedLayoutIds?: {
    image?: string;
  };
  onShareClick?: () => void;
  /** Optional handler to replay the chosen vehicle's 3D warp sequence */
  onReplayWarp?: (button: HTMLButtonElement) => void;
  /** Chosen teleportation vehicle ID for the interactive 3D miniature charm */
  vehicleMethod?: TeleportationMethodId;
  /** Optional handler to switch teleportation vehicle directly from confirmation */
  onSwitchVehicle?: (method: TeleportationMethodId) => void;
  /** Chosen teleportation vehicle label */
  vehicleLabel?: string;
  /** Queue position for this listing (e.g. "You're number 747 on the waiting list") — shown in title area when > 0 */
  queuePosition?: number | null;
}

const CHARM_SWITCHER_OPTIONS: Array<{ id: TeleportationMethodId; shortLabel: string }> = [
  { id: 'delorean', shortLabel: 'DeLorean' },
  { id: 'tardis', shortLabel: 'TARDIS' },
  { id: 'time-stone', shortLabel: 'Time Stone' },
];

export const BookingConfirmation: React.FC<BookingConfirmationProps> = ({
  className = '',
  style = {},
  title = 'Sample list title here',
  location = '1734 CE',
  date = '1734 CE',
  guests = '1 guest',
  price = '₿2,345 total',
  imageUrl = '',
  onLogoClick,
  topBanner,
  sharedLayoutIds,
  onShareClick,
  onReplayWarp,
  vehicleMethod,
  onSwitchVehicle,
  vehicleLabel,
  queuePosition = null,
  status = 'saved',
  deferCharm = false,
}) => {
  const waiting =
    queuePosition != null && queuePosition > 0
      ? `You're number ${queuePosition} on the waiting list.`
      : "You're on the waiting list.";
  const statusText = {
    saved: waiting,
    pending: "We're saving your spot on the waiting list…",
    offline: 'Waiting list preview. No booking was saved.',
    error: "We couldn't confirm your spot on the waiting list.",
  }[status];
  const statusDetail = {
    saved: "We're sending your time coordinates to the host and securing your arrival window. We'll email you when everything lines up.",
    pending: 'Your request is still in progress. Your place will appear here once it’s confirmed.',
    offline: 'This is a local preview of your trip. You can replay the warp below.',
    error: 'Please check your connection and return to the listing to try again.',
  }[status];
  const [isShareHovered, setIsShareHovered] = useState(false);
  const [cardTilt, setCardTilt] = useState({ x: 0, y: 0 });
  const [cardEntranceComplete, setCardEntranceComplete] = useState(false);
  const [confirmationImageGlare, setConfirmationImageGlare] = useState({ x: 50, y: 50, active: false });
  const shouldReduceMotion = !!useReducedMotion();
  const { isMobile, isTablet } = useDeviceType();
  const disableTilt = shouldReduceMotion || isMobile || isTablet;
  const supportsHover =
    typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)').matches;
  const enableImageGlare = supportsHover && !shouldReduceMotion;
  const cardTiltDisabled = disableTilt || !cardEntranceComplete;
  const glareBackground =
    'radial-gradient(circle 44px at var(--listing-glare-x, 50%) var(--listing-glare-y, 50%), hsla(2, 88%, 62%, 0.38) 0%, hsla(44, 95%, 62%, 0.34) 28%, hsla(190, 92%, 64%, 0.30) 56%, hsla(318, 92%, 66%, 0.32) 78%, hsla(318, 92%, 66%, 0) 100%)';

  const maxTiltDeg = 6;
  const handleCardMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (cardTiltDisabled) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const normX = (x - centerX) / centerX;
    const normY = (y - centerY) / centerY;
    setCardTilt({
      x: -normY * maxTiltDeg,
      y: normX * maxTiltDeg,
    });
  };
  const handleCardMouseLeave = () => {
    if (cardTiltDisabled) return;
    setCardTilt({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (shouldReduceMotion) {
      setCardEntranceComplete(true);
    }
  }, [shouldReduceMotion]);

  const updateConfirmationImageGlare = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableImageGlare) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relativeX = e.clientX - rect.left;
    const relativeY = e.clientY - rect.top;
    const percentX = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    const percentY = Math.max(0, Math.min(100, (relativeY / rect.height) * 100));
    setConfirmationImageGlare({ x: percentX, y: percentY, active: true });
  };

  const handleShare = () => {
    if (onShareClick) {
      onShareClick();
      return;
    }
    if (navigator.share) {
      navigator.share({
        title: 'Booking Confirmation',
        text: `Check out my booking at ${title}`,
        url: window.location.href,
      }).catch(console.error);
    } else {
      navigator.clipboard?.writeText(window.location.href).then(() => {
        alert('Share link copied to clipboard!');
      }).catch(() => alert('Share link copied to clipboard!'));
    }
  };

  // Responsive scale so card fits without overlapping logo; smaller on mobile to avoid scroll
  const s = isMobile ? 0.52 : isTablet ? 0.62 : 0.72;
  const px = (n: number) => `${Math.round(n * s)}px`;
  const buttonRadiusPx = `${Math.round(9 * s) + 4}px`;
  const topPaddingPx = Math.max(80, Math.round(80 * s));

  return (
    <div
      className={`booking-confirmation ${className}`}
      style={{
        width: '100%',
        height: '100dvh',
        backgroundColor: 'rgba(243, 239, 236, 1)',
        boxSizing: 'border-box',
        overflowX: 'hidden',
        overflowY: 'auto',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: '"Figtree", sans-serif',
        ...style,
      }}
    >
      <button
        type="button"
        onClick={onLogoClick}
        aria-label="WarpBnB home"
        style={{
          position: 'absolute',
          top: 24,
          left: 24,
          zIndex: 2,
          display: 'inline-flex',
          alignItems: 'center',
          border: 'none',
          background: 'transparent',
          padding: 4,
          cursor: onLogoClick ? 'pointer' : 'default',
        }}
      >
        <img src="/images/warp_black_logo.svg" alt="WarpBnB logo" style={{ width: 44, height: 44 }} />
      </button>

      <ArrivalBackdrop still={disableTilt} />

      {topBanner}

      {/* Main – top padding clears logo; scaled card fits in viewport */}
      <main
        style={{
          flex: 1,
          minHeight: 'min-content',
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: px(112),
          padding: `${topPaddingPx}px ${px(40)}`,
          width: '100%',
          maxWidth: px(1512),
          margin: '0 auto',
          boxSizing: 'border-box',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* The entrance wrapper owns translate/scale; the inner card owns pointer tilt. */}
        <motion.div
          initial={shouldReduceMotion ? false : {
            opacity: 0,
            y: isMobile ? 12 : 24,
            scale: isMobile ? 1 : 0.985,
          }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.42,
            ease: [0.22, 1, 0.36, 1],
          }}
          onAnimationComplete={() => setCardEntranceComplete(true)}
          style={{
            width: '100%',
            maxWidth: px(450),
            flexShrink: 0,
          }}
        >
          <section
            className="confirmation-listing-card"
            onMouseMove={handleCardMouseMove}
            onMouseLeave={handleCardMouseLeave}
            style={{
              width: '100%',
              minHeight: px(654),
              gap: px(14),
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: px(24),
              backgroundColor: 'rgba(255, 255, 255, 1)',
              border: '0.75px solid rgba(229, 231, 235, 1)',
              boxSizing: 'border-box',
              boxShadow: cardTilt.x !== 0 || cardTilt.y !== 0
                ? '0px 16px 32px rgba(31, 41, 55, 0.08), 0px 32px 48px rgba(31, 41, 55, 0.12)'
                : '0px 7.5px 7.5px rgba(31, 41, 55, 0.04), 0px 15px 18.75px rgba(31, 41, 55, 0.1)',
              borderRadius: px(27),
              transition: cardTiltDisabled
                ? 'box-shadow 0.25s ease'
                : 'transform 0.15s ease-out, box-shadow 0.2s ease',
              transform: cardTiltDisabled
                ? 'translateY(0)'
                : `perspective(900px) rotateX(${cardTilt.x}deg) rotateY(${cardTilt.y}deg) translateZ(${cardTilt.x !== 0 || cardTilt.y !== 0 ? 16 : 0}px)`,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: px(16),
                width: '100%',
              }}
            >
              <motion.div
                layoutId={sharedLayoutIds?.image}
                onMouseEnter={updateConfirmationImageGlare}
                onMouseMove={updateConfirmationImageGlare}
                onMouseLeave={() => setConfirmationImageGlare((prev) => ({ ...prev, active: false }))}
                style={{
                  height: px(381),
                  backgroundColor: 'rgba(200, 200, 200, 1)',
                  backgroundImage: imageUrl ? `url(${imageUrl})` : 'none',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  borderRadius: px(18),
                  overflow: 'hidden',
                  width: '100%',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: glareBackground,
                    opacity: confirmationImageGlare.active ? 0.5 : 0,
                    transition: 'opacity 0.2s ease',
                    pointerEvents: 'none',
                    mixBlendMode: 'screen',
                    filter: 'blur(4px) saturate(1.05)',
                    ['--listing-glare-x' as string]: `${confirmationImageGlare.x}%`,
                    ['--listing-glare-y' as string]: `${confirmationImageGlare.y}%`,
                  }}
                />
              </motion.div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: px(6) }}>
                <h2
                  style={{
                    margin: 0,
                    color: 'rgba(34, 34, 34, 1)',
                    fontSize: `max(15px, ${px(24)})`,
                    fontWeight: 500,
                    lineHeight: 1.2,
                  }}
                >
                  {title}
                </h2>
                <span
                  style={{
                    color: 'rgba(82, 82, 82, 1)',
                    fontSize: `max(12px, ${px(18)})`,
                    fontWeight: 400,
                    lineHeight: 1.25,
                  }}
                >
                  {location}
                </span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: px(4),
                width: '100%',
              }}
            >
              <span
                style={{
                  color: 'rgba(88, 88, 88, 1)',
                  fontSize: `max(12px, ${px(18)})`,
                  fontWeight: 400,
                  lineHeight: 1.25,
                }}
              >
                {guests}
              </span>
              <span
                style={{
                  color: 'rgba(88, 88, 88, 1)',
                  fontSize: `max(12px, ${px(18)})`,
                  fontWeight: 400,
                  lineHeight: 1.25,
                }}
              >
                {price}
              </span>
              {vehicleLabel && (
                <span
                  style={{
                    color: 'rgba(113, 113, 113, 1)',
                    fontSize: 12,
                    fontWeight: 400,
                    lineHeight: 1.25,
                    marginTop: px(2),
                  }}
                >
                  Via {vehicleLabel}
                </span>
              )}
            </div>
          </section>
        </motion.div>

        {/* Confirmation hierarchy follows the card with a short restrained stagger. */}
        <motion.section
          initial={shouldReduceMotion ? false : 'hidden'}
          animate="visible"
          variants={{
            hidden: {},
            visible: {
              transition: {
                delayChildren: shouldReduceMotion ? 0 : 0.07,
                staggerChildren: shouldReduceMotion ? 0 : 0.07,
              },
            },
          }}
          style={{
            width: '100%',
            maxWidth: `${Math.round(389.25 * 0.72) + 100}px`,
            display: 'flex',
            flexDirection: 'column',
            gap: '42px',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '17px' }}>
            <motion.h1
              tabIndex={-1}
              variants={{
                hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 16 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: shouldReduceMotion ? 0 : 0.38,
                    ease: [0.22, 1, 0.36, 1],
                  },
                },
              }}
              style={{
                margin: 0,
                color: 'rgba(0, 0, 0, 1)',
                fontSize: '43px',
                fontWeight: 500,
                lineHeight: 1.125,
                letterSpacing: '-0.5px',
              }}
            >
              {status === 'error' ? 'Booking unconfirmed' : 'Securing arrival window'}
            </motion.h1>
            <motion.p
              role="status"
              variants={{
                hidden: {
                  opacity: 0,
                  y: shouldReduceMotion ? 0 : 10,
                  filter: shouldReduceMotion ? 'none' : 'blur(3px)',
                },
                visible: {
                  opacity: 1,
                  y: 0,
                  filter: 'blur(0px)',
                  transition: {
                    duration: shouldReduceMotion ? 0 : 0.34,
                    ease: [0.22, 1, 0.36, 1],
                  },
                },
              }}
              style={{
                margin: 0,
                color: 'rgba(30, 28, 24, 1)',
                fontSize: '18px',
                fontWeight: 500,
                lineHeight: 1.2,
              }}
            >
              {statusText}
            </motion.p>
            <motion.p
              variants={{
                hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 10 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: shouldReduceMotion ? 0 : 0.34,
                    ease: [0.22, 1, 0.36, 1],
                  },
                },
              }}
              style={{
                margin: 0,
                color: 'rgba(30, 28, 24, 1)',
                fontSize: '18px',
                fontWeight: 400,
                lineHeight: 1.2,
              }}
            >
              {statusDetail}
            </motion.p>
          </div>

          {vehicleMethod && (
            <motion.div
              variants={{
                hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 10 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: shouldReduceMotion ? 0 : 0.34,
                    ease: [0.22, 1, 0.36, 1],
                  },
                },
              }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <InteractiveVehicleCharm
                key={vehicleMethod}
                method={vehicleMethod}
                deferred={deferCharm}
                reducedMotion={shouldReduceMotion}
              />
              {onSwitchVehicle && (
                <div
                  role="group"
                  aria-label="Choose a vehicle to replay"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    flexWrap: 'wrap',
                  }}
                >
                  {CHARM_SWITCHER_OPTIONS.map((opt) => {
                    const active = opt.id === vehicleMethod;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSwitchVehicle(opt.id)}
                        style={{
                          cursor: 'pointer',
                          padding: '7px 11px',
                          borderRadius: '9999px',
                          border: active
                            ? '1px solid rgba(30, 30, 30, 0.85)'
                            : '1px solid rgba(30, 30, 30, 0.14)',
                          backgroundColor: active
                            ? 'rgba(30, 30, 30, 0.92)'
                            : 'rgba(255, 255, 255, 0.56)',
                          color: active ? '#ffffff' : 'rgba(30, 30, 30, 0.78)',
                          fontSize: '12px',
                          fontWeight: 500,
                          fontFamily: '"Figtree", sans-serif',
                          letterSpacing: '-0.01em',
                          transition: 'all 180ms ease',
                        }}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          <motion.div
            variants={{
              hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 8 },
              visible: {
                opacity: 1,
                y: 0,
                transition: {
                  duration: shouldReduceMotion ? 0 : 0.3,
                  ease: [0.22, 1, 0.36, 1],
                },
              },
            }}
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: px(16),
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={handleShare}
              onMouseEnter={() => setIsShareHovered(true)}
              onMouseLeave={() => setIsShareHovered(false)}
              style={{
                cursor: 'pointer',
                flex: '0 0 auto',
                height: px(54),
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                padding: '25px 37px',
                backgroundColor: isShareHovered ? 'rgba(50, 50, 50, 1)' : 'rgba(30, 30, 30, 1)',
                border: 'none',
                boxShadow: '0px 0.75px 1.5px rgba(31, 41, 55, 0.08)',
                borderRadius: buttonRadiusPx,
                transition: 'all 0.2s ease',
              }}
              aria-label="Share booking"
            >
              <span
                style={{
                  color: 'rgba(255, 255, 255, 1)',
                  fontSize: '17px',
                  fontWeight: 400,
                  lineHeight: px(24),
                  letterSpacing: '-0.2px',
                }}
              >
                Share
              </span>
            </button>
            {onReplayWarp && (
              <button
                type="button"
                onClick={event => onReplayWarp(event.currentTarget)}
                style={{
                  cursor: 'pointer',
                  flex: '0 0 auto',
                  height: px(54),
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: '25px 24px',
                  backgroundColor: 'rgba(255, 255, 255, 0.72)',
                  border: '1px solid rgba(30, 30, 30, 0.16)',
                  borderRadius: buttonRadiusPx,
                  transition: 'all 0.2s ease',
                }}
                aria-label="Replay warp sequence"
              >
                <span
                  style={{
                    color: 'rgba(30, 30, 30, 1)',
                    fontSize: '16px',
                    fontWeight: 500,
                    lineHeight: px(24),
                    letterSpacing: '-0.2px',
                  }}
                >
                  Replay warp
                </span>
              </button>
            )}
          </motion.div>
        </motion.section>
      </main>

      <style>{`
        .booking-confirmation h1:focus { outline: none; }
        .booking-confirmation button:focus-visible {
          outline: 2px solid #9e244d;
          outline-offset: 3px;
        }
        @media (max-width: 1024px) {
          .booking-confirmation main {
            gap: 48px !important;
            padding: 80px 20px 40px 20px !important;
          }
          .booking-confirmation main > section:last-child {
            margin-top: 0 !important;
            max-width: 380px !important;
          }
        }
        @media (max-width: 767px) {
          .booking-confirmation main {
            gap: 20px !important;
            padding: 72px 16px 24px 16px !important;
          }
          .booking-confirmation main > section:last-child {
            gap: 20px !important;
          }
          .booking-confirmation h1 {
            font-size: 32px !important;
            line-height: 38px !important;
          }
          .booking-confirmation main > section:last-child p {
            font-size: 16px !important;
            line-height: 1.32 !important;
          }
          .booking-confirmation main > section:last-child > div:first-child {
            gap: 10px !important;
          }
          .booking-confirmation main > section:last-child > div:last-child button {
            flex: 1 1 auto !important;
            padding-inline: 16px !important;
          }
        }
      `}</style>
    </div>
  );
};
