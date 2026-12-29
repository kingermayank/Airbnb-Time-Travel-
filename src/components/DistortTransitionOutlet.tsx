import { motion, useReducedMotion } from 'framer-motion';
import { useLocation, useNavigationType, useOutlet } from 'react-router-dom';

export function DistortTransitionOutlet() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const navigation = useNavigationType();
  const reduceMotion = useReducedMotion();

  // Mount immediately so scrolling and data loading happen on the incoming page.
  // Keep history traversal instant and leave fixed controls in viewport coordinates.
  return (
    <motion.div
      key={pathname}
      initial={reduceMotion || navigation === 'POP' ? false : { opacity: 0.65 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      style={{ width: '100%', minHeight: '100%' }}
    >
      {outlet}
    </motion.div>
  );
}
