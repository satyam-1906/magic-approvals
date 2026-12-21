import { motion } from 'motion/react';
import { Check } from '@phosphor-icons/react';
import { TUTORIAL_ITEMS } from './landingConfig';
import { VideoPlayer } from './VideoPlayer';

export function TutorialsSection() {
  return (
    <section
      id="tutorials"
      className="relative overflow-hidden bg-[var(--canvas)] py-20 sm:py-28 text-[var(--ink)]"
    >
      {/* Low-intensity ambient radial wash per DESIGN.md */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60rem 40rem at 8% 12%, rgba(98, 201, 194, 0.12), transparent 60%), radial-gradient(52rem 38rem at 92% 72%, rgba(154, 140, 242, 0.12), transparent 58%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--brand)]">
            Interactive Product Walkthroughs
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl lg:text-5xl">
            Everything You Need. Nothing Complicated.
          </h2>
          <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
            Discover how Magic Approvals helps your organization create, manage, and automate approval workflows.
          </p>
        </div>

        <div className="mt-14 space-y-16 sm:space-y-24">
          {TUTORIAL_ITEMS.map((item, idx) => {
            const videoOnRight = idx % 2 === 1;
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12"
              >
                <div className={`lg:col-span-7 ${videoOnRight ? 'lg:order-2' : 'lg:order-1'}`}>
                  <VideoPlayer
                    src={item.videoUrl}
                    poster={item.posterUrl}
                    title={item.title}
                    durationLabel={item.durationLabel}
                  />
                </div>

                <div
                  className={`lg:col-span-5 space-y-4 ${
                    videoOnRight ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                    <span className="rounded-md bg-[var(--brand-soft)] px-2 py-0.5 tabular-nums text-[var(--brand)]">
                      {item.step}
                    </span>
                    <span>{item.subtitle}</span>
                  </div>

                  <h3 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-[28px] leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                    {item.description}
                  </p>

                  <ul className="space-y-2 pt-1">
                    {item.highlights.map((hl) => (
                      <li
                        key={hl}
                        className="flex items-center gap-2.5 text-sm text-[var(--ink)]"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                          <Check size={12} weight="bold" />
                        </span>
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
