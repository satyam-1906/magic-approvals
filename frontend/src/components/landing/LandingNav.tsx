import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, DownloadSimple, List, Moon, Sun, X } from '@phosphor-icons/react';
import { BrandMark } from '../ui/BrandMark';
import { ANDROID_APK_URL } from './landingConfig';
import type { LandingTheme } from './neatConfigs';

interface LandingNavProps {
  isAuthenticated: boolean;
  theme: LandingTheme;
  onToggleTheme: () => void;
  onScrollToSection: (sectionId: string) => void;
}

export function LandingNav({
  isAuthenticated,
  theme,
  onToggleTheme,
  onScrollToSection,
}: LandingNavProps) {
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
          className="liquid-glass-strong relative flex h-16 items-center justify-between rounded-2xl px-4 sm:px-5"
        >
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Magic Approvals home"
            className="flex items-center gap-2.5 shrink-0 text-[var(--ink)]"
          >
            <BrandMark compact />
            <span className="text-sm font-semibold tracking-tight text-[var(--ink)]">
              Magic Approvals
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleNavClick('features')}
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('tutorials')}
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              Tutorials
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('pricing')}
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              Contact
            </button>
            <Link
              to="/docs"
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              Docs
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={ANDROID_APK_URL}
              target="_blank"
              rel="noopener noreferrer"
              download="magic-approvals.apk"
              aria-label="Download Magic Approvals Android App"
              className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)]/80 px-3 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)] active:scale-[0.98] whitespace-nowrap"
            >
              <DownloadSimple size={15} weight="bold" className="text-[var(--brand)]" />
              <span>Download App</span>
            </a>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)]/80 text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)] active:scale-[0.95]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === 'dark' ? (
                  <motion.span
                    key="sun"
                    initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex"
                  >
                    <Sun size={18} weight="duotone" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex"
                  >
                    <Moon size={18} weight="duotone" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <div className="hidden md:flex items-center gap-2">
              {isAuthenticated ? (
                <Link
                  to="/org"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--brand-strong)] active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Open Workspaces</span>
                  <ArrowRight size={15} weight="bold" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex h-10 items-center rounded-xl px-3.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] whitespace-nowrap"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--brand-strong)] active:scale-[0.98] whitespace-nowrap"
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] md:hidden"
            >
              {mobileOpen ? <X size={18} /> : <List size={18} />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="liquid-glass-strong mt-2 rounded-2xl p-4 md:hidden"
            >
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => handleNavClick('features')}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Features
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('tutorials')}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Tutorials
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('pricing')}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Pricing
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('contact')}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Contact
                </button>
                <Link
                  to="/docs"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Docs
                </Link>
              </div>
              <div className="mt-3 flex flex-col gap-2 border-t border-[var(--line)] pt-3">
                <a
                  href={ANDROID_APK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  download="magic-approvals.apk"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)]"
                >
                  <DownloadSimple size={16} weight="bold" className="text-[var(--brand)]" />
                  <span>Download Android App</span>
                </a>
                {isAuthenticated ? (
                  <Link
                    to="/org"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-semibold text-white"
                  >
                    <span>Open Workspaces</span>
                    <ArrowRight size={15} weight="bold" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)]"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-semibold text-white"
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
