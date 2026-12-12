import { motion } from 'framer-motion';

// The vehicle and the booking card are staged on the same surface.
export function ArrivalBackdrop({ still = false }: { still?: boolean }) {
  return (
    <>
      {' '}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at 12% 22%, rgba(255,255,255,0.7), transparent 44%), radial-gradient(circle at 88% 78%, rgba(236,225,212,0.7), transparent 42%)',
          zIndex: 0,
        }}
      />
      <motion.div
        aria-hidden
        animate={still ? undefined : { x: [0, 14, 0], y: [0, -10, 0] }}
        transition={still ? undefined : { duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          top: '14%',
          right: '-5%',
          width: 320,
          height: 320,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(215,4,102,0.16) 0%, rgba(215,4,102,0.02) 65%, transparent 100%)',
          filter: 'blur(6px)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 0.05,
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0px, rgba(0,0,0,0.5) 1px, transparent 1px, transparent 3px)',
          zIndex: 0,
        }}
      />
    </>
  );
}
