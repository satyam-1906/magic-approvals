import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { Play } from '@phosphor-icons/react';

export type CursorMode = 'default' | 'button' | 'video' | 'card';

/**
 * Custom pointer system for desktop pointer devices.
 * Uses MotionValues + springs so pointer movement never triggers React re-renders.
 * Automatically disabled on touch devices and when prefers-reduced-motion is active.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const dotX = useSpring(rawX, { stiffness: 900, damping: 45, mass: 0.25 });
  const dotY = useSpring(rawY, { stiffness: 900, damping: 45, mass: 0.25 });

  const ringX = useSpring(rawX, { stiffness: 260, damping: 28, mass: 0.55 });
  const ringY = useSpring(rawY, { stiffness: 260, damping: 28, mass: 0.55 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (coarse || reduced) return;

    setEnabled(true);

    const onMove = (e: PointerEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      if (!visible) setVisible(true);

      const target = e.target as HTMLElement | null;
      const cursorZone = target?.closest<HTMLElement>('[data-cursor]');
      const explicit = cursorZone?.dataset.cursor as CursorMode | undefined;
      if (explicit && ['default', 'button', 'video', 'card'].includes(explicit)) {
        setMode(explicit);
        return;
      }

      if (target?.closest('a, button, [role="button"], input, select, textarea')) {
        setMode('button');
      } else {
        setMode('default');
      }
    };

    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
    };
  }, [rawX, rawY, visible]);

  if (!enabled) return null;

  const ringSize =
    mode === 'video' ? 54 : mode === 'button' ? 44 : mode === 'card' ? 38 : 30;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
      style={{ opacity: visible ? 1 : 0, transition: 'opacity 180ms ease' }}
    >
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
          width: ringSize,
          height: ringSize,
        }}
        animate={{
          width: ringSize,
          height: ringSize,
          borderColor:
            mode === 'video'
              ? 'rgba(98, 201, 194, 0.85)'
              : mode === 'button'
                ? 'rgba(52, 87, 213, 0.85)'
                : 'rgba(23, 33, 43, 0.24)',
          backgroundColor:
            mode === 'video'
              ? 'rgba(98, 201, 194, 0.16)'
              : mode === 'button'
                ? 'rgba(52, 87, 213, 0.12)'
                : 'rgba(255, 255, 255, 0.08)',
        }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 left-0 flex items-center justify-center rounded-full border backdrop-blur-[2px]"
      >
        {mode === 'video' && (
          <Play size={16} weight="fill" className="text-[#3457D5] ml-0.5" />
        )}
      </motion.div>

      <motion.div
        style={{
          x: dotX,
          y: dotY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: mode === 'video' ? 0 : mode === 'button' ? 0.65 : 1,
          backgroundColor: mode === 'button' ? '#3457D5' : '#17212B',
        }}
        transition={{ duration: 0.14 }}
        className="fixed top-0 left-0 h-2 w-2 rounded-full shadow-[0_0_8px_rgba(52,87,213,0.45)]"
      />
    </div>
  );
}
