import { motion } from 'motion/react';
import { CheckCircle, GitBranch, Stack, UsersThree } from '@phosphor-icons/react';
import { TRUST_CAPABILITIES } from './landingConfig';

const ICONS = [Stack, GitBranch, UsersThree, CheckCircle] as const;

export function TrustStrip() {
  return (
    <section
      id="features"
      aria-label="Core platform capabilities"
      className="relative bg-gradient-to-b from-[#F5F7FA] via-[#FFFFFF] to-[#F5F7FA] py-16 text-[var(--ink)]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_CAPABILITIES.map((item, idx) => {
            const Icon = ICONS[idx];
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                data-cursor="card"
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-5 transition-colors hover:border-[var(--brand)]/40 hover:bg-[var(--surface)]"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Icon size={18} weight="duotone" />
                </div>
                <h2 className="mt-3.5 text-sm font-semibold text-[var(--ink)]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {item.detail}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
