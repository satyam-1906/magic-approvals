import { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import {
  CheckCircle,
  Clock,
  FileText,
  Fingerprint,
  ShieldCheck,
  Sparkle,
} from '@phosphor-icons/react';
import { NeatMirrorCanvas } from './NeatCanvas';

interface HeroLifecycleVisualProps {
  heroCanvas: HTMLCanvasElement | null;
}

type StageId = 'created' | 'review' | 'approved';

const STAGES: Array<{
  id: StageId;
  step: string;
  label: string;
  actor: string;
  meta: string;
  badge: string;
  accent: string;
  softBg: string;
}> = [
  {
    id: 'created',
    step: '01',
    label: 'Request Created',
    actor: 'Student Council · Event Lead',
    meta: 'Proposal PDF parsed · 9 requirements extracted',
    badge: 'Draft & Submitted',
    accent: '#3567A8',
    softBg: '#EAF2FC',
  },
  {
    id: 'review',
    step: '02',
    label: 'Under Review',
    actor: 'Faculty Advisor · Stage 2 of 3',
    meta: 'Budget & auditorium clearance verified in thread',
    badge: 'Active Review',
    accent: '#3457D5',
    softBg: '#EAF0FF',
  },
  {
    id: 'approved',
    step: '03',
    label: 'Approved',
    actor: 'Dean of Student Affairs',
    meta: 'Reviewer passcode verified · RSA-PSS sealed',
    badge: 'Signed & Locked',
    accent: '#16845B',
    softBg: '#E8F6EF',
  },
];

export function HeroLifecycleVisual({ heroCanvas }: HeroLifecycleVisualProps) {
  const [activeStage, setActiveStage] = useState<StageId>('review');

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-5, 5]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4, -4]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const currentStage = STAGES.find((s) => s.id === activeStage) ?? STAGES[1];

  return (
    <div
      data-cursor="card"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative mx-auto w-full max-w-[600px] [perspective:1200px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-[32px] border border-[var(--line-strong)]/60 opacity-70"
      />

      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="liquid-glass-strong relative overflow-hidden rounded-3xl p-4 sm:p-5"
      >
        {/* Mirrored NEAT gradient depth inside the glass card — zero extra WebGL contexts */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-35"
        >
          <NeatMirrorCanvas
            sourceCanvas={heroCanvas}
            cx={0.62}
            cy={0.42}
            zoom={1.8}
            fps={24}
            opacity={0.45}
            blurPx={32}
          />
        </div>

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <FileText size={16} weight="duotone" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--ink)]">
                  Annual Tech Symposium · MA-2026-4092
                </div>
                <div className="text-[11px] text-[var(--ink-secondary)]">
                  SAC Institutional Council · 3-Stage Chain
                </div>
              </div>
            </div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: `${currentStage.accent}1A`,
                color: currentStage.accent,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: currentStage.accent }}
              />
              {currentStage.badge}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {STAGES.map((stage, idx) => {
              const isSelected = stage.id === activeStage;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStage(stage.id)}
                  className={`relative rounded-2xl border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-[var(--brand)]/40 bg-[var(--surface)] shadow-[var(--shadow-card)]'
                      : 'border-[var(--line)] bg-[var(--surface-subtle)]/85 hover:border-[var(--line-strong)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Stage {stage.step}
                    </span>
                    {idx < 2 ? (
                      <Clock
                        size={13}
                        weight="bold"
                        style={{ color: isSelected ? stage.accent : '#7C8996' }}
                      />
                    ) : (
                      <CheckCircle
                        size={13}
                        weight="bold"
                        style={{ color: isSelected ? stage.accent : '#7C8996' }}
                      />
                    )}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-[var(--ink)]">
                    {stage.label}
                  </div>
                  <div className="mt-1 text-[11px] leading-snug text-[var(--ink-secondary)]">
                    {stage.actor}
                  </div>
                  {isSelected && (
                    <motion.div
                      layoutId="hero-stage-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="mt-2.5 h-0.5 w-full rounded-full"
                      style={{ backgroundColor: stage.accent }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--brand)]">
                <Sparkle size={13} weight="bold" />
                <span>Stage Telemetry</span>
              </div>
              <div className="mt-1.5 text-xs font-medium text-[var(--ink)]">
                {currentStage.label}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                {currentStage.meta}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--success)]">
                <ShieldCheck size={13} weight="bold" />
                <span>Cryptographic Guard</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                <Fingerprint size={15} className="text-[var(--brand)]" />
                <span>Reviewer Passcode + RSA-PSS</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                AES-256-GCM encrypted dossier ready for PDF export.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
