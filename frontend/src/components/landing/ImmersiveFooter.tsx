import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionTemplate, useMotionValue } from 'motion/react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { BrandMark } from '../ui/BrandMark';
import { NeatBackground } from './NeatCanvas';
import { createFooterNeatConfig } from './neatConfigs';
import { getConfiguredSocialLinks } from './landingConfig';

interface ImmersiveFooterProps {
  isAuthenticated: boolean;
  onScrollToSection: (sectionId: string) => void;
}

const REEDED_COLUMNS = Array.from({ length: 18 }, (_, i) => i);

export function ImmersiveFooter({
  isAuthenticated,
  onScrollToSection,
}: ImmersiveFooterProps) {
  const year = new Date().getFullYear();
  const socialLinks = getConfiguredSocialLinks();

  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(60);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);

  const mouseGlow = useMotionTemplate`radial-gradient(520px circle at ${pointerX}% ${pointerY}%, rgba(98, 201, 194, 0.2), rgba(154, 140, 242, 0.12) 40%, transparent 70%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    pointerX.set(px);
    pointerY.set(py);
    setCoords({
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top),
    });
  };

  const handlePointerLeave = () => {
    setCoords(null);
  };

  return (
    <footer className="relative bg-[#F8FAFC] px-3 pt-8 pb-4 sm:px-6 sm:pb-6">
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative mx-auto flex min-h-[82dvh] max-w-[1440px] flex-col justify-between overflow-hidden rounded-[28px] border border-[#293746]/80 bg-[#0D131B] px-6 pt-10 pb-6 text-[#EDF3F8] shadow-[0_28px_80px_rgba(13,19,27,0.22)] sm:px-10 sm:pt-12"
      >
        {/* Animated NEAT fluid wave background */}
        <NeatBackground
          buildConfig={createFooterNeatConfig}
          fallbackGradient="radial-gradient(60rem 40rem at 20% 25%, rgba(52, 87, 213, 0.45), transparent 60%), radial-gradient(52rem 38rem at 80% 70%, rgba(154, 140, 242, 0.35), transparent 58%), #0D131B"
        />

        {/* Subtle dark readability scrim at top */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0D131B]/72 via-[#0D131B]/25 to-[#0D131B]/55"
        />

        {/* Giant display brand typography layered behind reeded glass */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-12 sm:bottom-10 flex items-center justify-center overflow-hidden px-4 select-none"
        >
          <span className="whitespace-nowrap text-center font-semibold tracking-tighter leading-none text-white/[0.16] text-[clamp(3rem,11.2vw,10.5rem)]">
            Magic Approvals
          </span>
        </div>

        {/* Vertical reeded/fluted glass columns creating refraction over NEAT + giant text */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-18"
        >
          {REEDED_COLUMNS.map((col) => (
            <div
              key={col}
              className={`h-full border-r border-white/[0.045] bg-gradient-to-r from-white/[0.03] via-transparent to-black/[0.12] backdrop-blur-[8px] ${
                col >= 6 ? 'hidden sm:block' : ''
              } ${col >= 12 ? 'sm:hidden lg:block' : ''}`}
            />
          ))}
        </div>

        {/* Pointer-reactive ambient spotlight */}
        <motion.div
          aria-hidden="true"
          style={{ background: mouseGlow }}
          className="pointer-events-none absolute inset-0"
        />

        {/* Subtle coordinate crosshair readout on hover (desktop) */}
        {coords && (
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:flex items-center gap-2 absolute bottom-16 right-8 z-20 rounded-md border border-white/10 bg-[#0D131B]/55 px-2.5 py-1 text-[10px] font-mono tabular-nums text-[#AAB7C4] backdrop-blur-md"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#62C9C2]" />
            <span>
              {coords.x}, {coords.y}
            </span>
          </div>
        )}

        {/* Top Footer Grid */}
        <div className="relative z-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ duration: 0.2 }}
              className="inline-flex items-center gap-3"
            >
              <BrandMark compact />
              <span className="text-base font-semibold tracking-tight text-white">
                Magic Approvals
              </span>
            </motion.div>

            <p className="max-w-xs text-sm leading-relaxed text-[#AAB7C4]">
              Approve. Automate. Accelerate. Institutional approval workflows for organizations that ship.
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-[#EDF3F8]">
              <span className="h-2 w-2 rounded-full bg-[#34B883] shadow-[0_0_8px_#34B883]" />
              <span>All systems operational</span>
            </div>
          </div>

          {/* Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#7E8E9E]">Navigation</div>
              <ul className="space-y-2 text-sm text-[#EDF3F8]/90">
                <li>
                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="transition hover:text-[#8EA7FF]"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('features')}
                    className="transition hover:text-[#8EA7FF]"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('tutorials')}
                    className="transition hover:text-[#8EA7FF]"
                  >
                    Tutorials
                  </button>
                </li>
                <li>
                  <Link to="/pricing" className="transition hover:text-[#8EA7FF]">
                    Pricing
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('contact')}
                    className="transition hover:text-[#8EA7FF]"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#7E8E9E]">Product</div>
              <ul className="space-y-2 text-sm text-[#EDF3F8]/90">
                <li>
                  <Link
                    to={isAuthenticated ? '/org' : '/register'}
                    className="transition hover:text-[#8EA7FF]"
                  >
                    {isAuthenticated ? 'Workspaces' : 'Get Started'}
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="transition hover:text-[#8EA7FF]">
                    Login
                  </Link>
                </li>
                <li>
                  <a
                    href="mailto:support@magicapprovals.in"
                    className="transition hover:text-[#8EA7FF]"
                  >
                    Help / Support
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#7E8E9E]">Legal</div>
              <ul className="space-y-2 text-sm text-[#EDF3F8]/90">
                <li>
                  <Link to="/terms-of-service" className="transition hover:text-[#8EA7FF]">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/privacy-policy" className="transition hover:text-[#8EA7FF]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/subscription-policy" className="transition hover:text-[#8EA7FF]">
                    Subscription Policy
                  </Link>
                </li>
                <li>
                  <Link to="/refund-policy" className="transition hover:text-[#8EA7FF]">
                    Refund Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Action & Socials Column */}
          <div className="lg:col-span-3 space-y-4">
            <div className="text-xs font-medium text-[#AAB7C4]">
              Ready to streamline your approvals?
            </div>
            <Link
              to={isAuthenticated ? '/org' : '/register'}
              className="group flex h-11 w-full items-center justify-between rounded-xl border border-white/15 bg-white/[0.08] px-4 text-sm font-medium text-white backdrop-blur-md transition hover:border-[#8EA7FF]/60 hover:bg-white/[0.14]"
            >
              <span>{isAuthenticated ? 'Open Workspaces' : 'Get Started Free'}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3457D5] text-white transition-transform group-hover:translate-x-0.5">
                <ArrowRight size={14} weight="bold" />
              </span>
            </Link>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socialLinks.map((s) => (
                  <a
                    key={s.id}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-[#EDF3F8] transition hover:border-[#62C9C2]/50 hover:bg-white/[0.1]"
                  >
                    <span>{s.label}</span>
                    <ArrowUpRight size={11} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="relative z-10 mt-28 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-[#AAB7C4] sm:flex-row">
          <div>
            © {year} Magic Approvals · Operated by Satyam Samal. All rights reserved.
          </div>
          <div>
            Institutional Workflow & Cryptographic Approval Platform
          </div>
        </div>
      </div>
    </footer>
  );
}
