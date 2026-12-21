import { motion } from 'motion/react';
import { Check } from '@phosphor-icons/react';
import { TUTORIAL_ITEMS } from './landingConfig';
import { VideoPlayer } from './VideoPlayer';

export function TutorialsSection() {
  return (
    <section
      id="tutorials"
      className="relative overflow-hidden bg-[#080719] py-20 sm:py-28 text-white"
    >
      {/* Low-intensity ambient radial atmosphere — keeps tutorial text crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 15% 25%, rgba(84, 37, 199, 0.24), transparent 70%), radial-gradient(ellipse 55% 40% at 85% 70%, rgba(40, 197, 232, 0.14), transparent 70%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8247FF]/35 bg-[#8247FF]/10 px-3 py-1 text-xs font-semibold text-[#C4A8FF]">
            Interactive Product Walkthroughs
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Everything You Need. Nothing Complicated.
          </h2>
          <p className="text-base leading-relaxed text-slate-300">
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
                  <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#28C5E8]">
                    <span className="rounded-md border border-[#28C5E8]/35 bg-[#28C5E8]/10 px-2 py-0.5 tabular-nums">
                      {item.step}
                    </span>
                    <span>{item.subtitle}</span>
                  </div>

                  <h3 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px] leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                    {item.description}
                  </p>

                  <ul className="space-y-2 pt-1">
                    {item.highlights.map((hl) => (
                      <li
                        key={hl}
                        className="flex items-center gap-2.5 text-sm text-slate-200"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8247FF]/25 text-[#C4A8FF]">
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
