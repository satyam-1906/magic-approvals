import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, List, X } from '@phosphor-icons/react';
import { BrandMark } from '../ui/BrandMark';

interface LandingNavProps {
  isAuthenticated: boolean;
  onScrollToSection: (sectionId: string) => void;
}

export function LandingNav({ isAuthenticated, onScrollToSection }: LandingNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (sectionId: string) => {
    setMobileOpen(false);
    onScrollToSection(sectionId);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto max-w-7xl">
        <nav
          aria-label="Primary navigation"
          className="relative flex h-16 items-center justify-between rounded-2xl border border-white/15 bg-[#080719]/65 px-4 sm:px-5 shadow-[0_12px_40px_rgba(8,7,25,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl"
        >
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Magic Approvals home"
            className="flex items-center gap-2.5 shrink-0 text-white"
          >
            <BrandMark compact />
            <span className="text-sm font-semibold tracking-tight text-white">
              Magic Approvals
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleNavClick('features')}
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('tutorials')}
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              Tutorials
            </button>
            <Link
              to="/pricing"
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              Pricing
            </Link>
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              Contact
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              <Link
                to="/org"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#8247FF] px-4 text-sm font-semibold text-white shadow-[0_0_24px_rgba(130,71,255,0.45)] transition hover:bg-[#6E34F2] active:scale-[0.98] whitespace-nowrap"
              >
                <span>Open Workspaces</span>
                <ArrowRight size={15} weight="bold" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center rounded-xl px-3.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#8247FF] px-4 text-sm font-semibold text-white shadow-[0_0_24px_rgba(130,71,255,0.45)] transition hover:bg-[#6E34F2] active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Get Started</span>
                  <ArrowRight size={15} weight="bold" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white md:hidden"
          >
            {mobileOpen ? <X size={18} /> : <List size={18} />}
          </button>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 rounded-2xl border border-white/15 bg-[#0E0B29]/95 p-4 shadow-2xl backdrop-blur-xl md:hidden"
            >
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => handleNavClick('features')}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/10"
                >
                  Features
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('tutorials')}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/10"
                >
                  Tutorials
                </button>
                <Link
                  to="/pricing"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                >
                  Pricing
                </Link>
                <button
                  type="button"
                  onClick={() => handleNavClick('contact')}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/10"
                >
                  Contact
                </button>
              </div>
              <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
                {isAuthenticated ? (
                  <Link
                    to="/org"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#8247FF] px-4 text-sm font-semibold text-white"
                  >
                    <span>Open Workspaces</span>
                    <ArrowRight size={15} weight="bold" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-white"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#8247FF] px-4 text-sm font-semibold text-white"
                    >
                      <span>Get Started</span>
                      <ArrowRight size={15} weight="bold" />
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
