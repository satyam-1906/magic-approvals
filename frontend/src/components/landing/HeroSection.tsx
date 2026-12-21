import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, PlayCircle } from '@phosphor-icons/react';
import { NeatBackground } from './NeatCanvas';
import { createHeroNeatConfig } from './neatConfigs';
import { HeroLifecycleVisual } from './HeroLifecycleVisual';

interface HeroSectionProps {
  isAuthenticated: boolean;
  onWatchDemo: () => void;
}

export function HeroSection({ isAuthenticated, onWatchDemo }: HeroSectionProps) {
  const [heroCanvas, setHeroCanvas] = useState<HTMLCanvasElement | null>(null);
  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    setHeroCanvas(canvas);
  }, []);

  return (
    <section
      id="hero"
      className="relative flex min-h-[100dvh] items-center overflow-hidden bg-[#080719] pt-24 pb-16 text-white"
    >
      <NeatBackground
        buildConfig={createHeroNeatConfig}
        eager
        onCanvasReady={handleCanvasReady}
      />

      {/* Contrast scrim so display typography always stays crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_35%,rgba(8,7,25,0.68),rgba(8,7,25,0.32)_55%,rgba(8,7,25,0.75)_100%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <h1 className="text-4xl font-semibold tracking-tight leading-[1.06] text-white sm:text-5xl lg:text-6xl">
              Streamline Approvals.{' '}
              <span className="bg-gradient-to-r from-[#C4A8FF] via-[#8247FF] to-[#28C5E8] bg-clip-text text-transparent">
                Magically.
              </span>
            </h1>

            <p className="max-w-[48ch] text-base leading-relaxed text-slate-200/90 sm:text-lg">
              Automate workflows, simplify approvals, and bring your entire organization onto one seamless platform. Spend less time chasing signatures and more time getting things done.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to={isAuthenticated ? '/org' : '/register'}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#8247FF] px-6 text-sm font-semibold text-white shadow-[0_0_32px_rgba(130,71,255,0.5)] transition hover:bg-[#6E34F2] active:scale-[0.98] whitespace-nowrap"
              >
                <span>{isAuthenticated ? 'Open Workspaces' : 'Get Started Free'}</span>
                <ArrowRight size={16} weight="bold" />
              </Link>

              <button
                type="button"
                onClick={onWatchDemo}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/15 active:scale-[0.98] whitespace-nowrap"
              >
                <PlayCircle size={18} weight="duotone" className="text-[#28C5E8]" />
                <span>Watch Demo</span>
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <HeroLifecycleVisual heroCanvas={heroCanvas} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
