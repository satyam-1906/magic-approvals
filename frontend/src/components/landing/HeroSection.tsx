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
      className="relative flex min-h-[100dvh] items-center overflow-hidden bg-[var(--canvas)] pt-24 pb-16 text-[var(--ink)]"
    >
      <NeatBackground
        buildConfig={createHeroNeatConfig}
        eager
        onCanvasReady={handleCanvasReady}
      />

      {/* Soft light scrim so primary ink stays crisp against the Clouds NEAT canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_24%_38%,rgba(245,247,250,0.72),rgba(245,247,250,0.28)_58%,rgba(245,247,250,0.55)_100%)]"
      />

      {/* Seamless bottom fade into TrustStrip — zero abrupt cut */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-[#F5F7FA]"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <h1 className="text-4xl font-semibold tracking-tight leading-[1.06] text-[var(--ink)] sm:text-5xl lg:text-6xl">
              Streamline Approvals.{' '}
              <span className="text-[var(--brand)]">Magically.</span>
            </h1>

            <p className="max-w-[48ch] text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              Automate workflows, simplify approvals, and bring your entire organization onto one seamless platform. Spend less time chasing signatures and more time getting things done.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to={isAuthenticated ? '/org' : '/register'}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--brand)] px-6 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(52,87,213,0.28)] transition hover:bg-[var(--brand-strong)] active:scale-[0.98] whitespace-nowrap"
              >
                <span>{isAuthenticated ? 'Open Workspaces' : 'Get Started Free'}</span>
                <ArrowRight size={16} weight="bold" />
              </Link>

              <button
                type="button"
                onClick={onWatchDemo}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)]/90 px-5 text-sm font-semibold text-[var(--ink)] backdrop-blur-md transition hover:bg-[var(--surface)] active:scale-[0.98] whitespace-nowrap"
              >
                <PlayCircle size={18} weight="duotone" className="text-[var(--brand)]" />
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
