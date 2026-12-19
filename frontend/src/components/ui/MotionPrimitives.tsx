import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const FLUID_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];

export function PageTransition({
  children,
  routeKey,
}: {
  children: ReactNode;
  routeKey: string;
}) {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: FLUID_EASE }}
      className="min-h-[100dvh]"
    >
      {children}
    </motion.div>
  );
}

export function TabPanelTransition({
  children,
  tabKey,
  className = '',
}: {
  children: ReactNode;
  tabKey: string;
  className?: string;
}) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={tabKey}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.18, ease: FLUID_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function CompletionBannerTransition({
  show,
  children,
}: {
  show: boolean;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.985 }}
          transition={{ duration: 0.2, ease: FLUID_EASE }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
