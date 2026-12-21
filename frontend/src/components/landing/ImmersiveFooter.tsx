import { Link } from 'react-router-dom';
import { motion, useMotionTemplate, useMotionValue } from 'motion/react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { BrandMark } from '../ui/BrandMark';
import { NeatBackground } from './NeatCanvas';
import { createFooterNeatConfig } from './neatConfigs';
import { getConfiguredSocialLinks } from './landingConfig';

interface ImmersiveFooterProps {
  isAuthenticated: boolean;
  onScrollToSection: (sectionId: string) => void;
}

export function ImmersiveFooter({
  isAuthenticated,
  onScrollToSection,
}: ImmersiveFooterProps) {
  const year = new Date().getFullYear();
  const socialLinks = getConfiguredSocialLinks();

  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(35);
  const mouseGlow = useMotionTemplate`radial-gradient(600px circle at ${pointerX}% ${pointerY}%, rgba(98, 201, 194, 0.14), transparent 65%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set(((e.clientX - rect.left) / rect.width) * 100);
    pointerY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  return (
    <footer
      onPointerMove={handlePointerMove}
      className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-[#0D131B] pt-24 pb-12 text-[#EDF3F8]"
    >
      <NeatBackground
        buildConfig={createFooterNeatConfig}
        fallbackGradient="radial-gradient(60rem 40rem at 20% 20%, rgba(52, 87, 213, 0.25), transparent 60%), radial-gradient(52rem 38rem at 80% 75%, rgba(98, 201, 194, 0.18), transparent 58%), #0D131B"
      />

      {/* Subtle architectural perspective grid + glowing horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 60%, black, transparent)',
        }}
      />

      <motion.div
        aria-hidden="true"
        style={{ background: mouseGlow }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Glowing Horizon Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#62C9C2]/65 to-transparent shadow-[0_0_28px_rgba(98,201,194,0.65)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#293746] bg-[#141D28]/78 p-8 sm:p-12 shadow-[0_24px_70px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-5 space-y-4">
              <motion.div
                whileHover={{ scale: 1.03 }}
                transition={{ duration: 0.2 }}
                className="inline-flex items-center gap-3"
              >
                <BrandMark />
                <span className="text-lg font-semibold tracking-tight text-white">
                  Magic Approvals
                </span>
              </motion.div>

              <p className="text-xl font-medium tracking-tight text-[#8EA7FF]">
                Approve. Automate. Accelerate.
              </p>

              <p className="max-w-sm text-sm leading-relaxed text-[#AAB7C4]">
                Institutional workflow automation with structured requirements, cryptographic RSA-PSS signatures, and mobile biometric sign-off.
              </p>

              {socialLinks.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {socialLinks.map((s) => (
                    <a
                      key={s.id}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#28C5E8]/50 hover:bg-white/10"
                    >
                      <span>{s.label}</span>
                      <ArrowUpRight size={12} />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation, Product & Legal Columns */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Navigation
                </div>
                <ul className="space-y-2.5 text-sm text-slate-200">
                  <li>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="transition hover:text-[#28C5E8]"
                    >
                      Home
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onScrollToSection('features')}
                      className="transition hover:text-[#28C5E8]"
                    >
                      Features
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onScrollToSection('tutorials')}
                      className="transition hover:text-[#28C5E8]"
                    >
                      Tutorials
                    </button>
                  </li>
                  <li>
                    <Link to="/pricing" className="transition hover:text-[#28C5E8]">
                      Pricing
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onScrollToSection('contact')}
                      className="transition hover:text-[#28C5E8]"
                    >
                      Contact
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Product
                </div>
                <ul className="space-y-2.5 text-sm text-slate-200">
                  <li>
                    <Link
                      to={isAuthenticated ? '/org' : '/register'}
                      className="transition hover:text-[#28C5E8]"
                    >
                      {isAuthenticated ? 'Workspaces' : 'Get Started'}
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="transition hover:text-[#28C5E8]">
                      Login
                    </Link>
                  </li>
                  <li>
                    <a
                      href="mailto:support@magicapprovals.in"
                      className="transition hover:text-[#28C5E8]"
                    >
                      Help / Support
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Legal
                </div>
                <ul className="space-y-2.5 text-sm text-slate-200">
                  <li>
                    <Link to="/terms-of-service" className="transition hover:text-[#28C5E8]">
                      Terms of Service
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy-policy" className="transition hover:text-[#28C5E8]">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/subscription-policy" className="transition hover:text-[#28C5E8]">
                      Subscription Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/refund-policy" className="transition hover:text-[#28C5E8]">
                      Refund Policy
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto mt-10 flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-300/80 sm:flex-row sm:px-6 lg:px-8">
        <div>
          © {year} Magic Approvals · Operated by Satyam Samal. All rights reserved.
        </div>
        <div>
          Institutional Workflow & Cryptographic Approval Platform
        </div>
      </div>
    </footer>
  );
}
