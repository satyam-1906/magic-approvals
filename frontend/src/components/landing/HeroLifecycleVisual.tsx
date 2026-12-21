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
}> = [
  {
    id: 'created',
    step: '01',
    label: 'Request Created',
    actor: 'Student Council · Event Lead',
    meta: 'Proposal PDF parsed · 9 requirements extracted',
    badge: 'Draft & Submitted',
    accent: '#28C5E8',
  },
  {
    id: 'review',
    step: '02',
    label: 'Under Review',
    actor: 'Faculty Advisor · Stage 2 of 3',
    meta: 'Budget & auditorium clearance verified in thread',
    badge: 'Active Review',
    accent: '#8247FF',
  },
  {
    id: 'approved',
    step: '03',
    label: 'Approved',
    actor: 'Dean of Student Affairs',
    meta: 'Biometric challenge passed · RSA-PSS sealed',
    badge: 'Signed & Locked',
    accent: '#34D399',
  },
];

export function HeroLifecycleVisual({ heroCanvas }: HeroLifecycleVisualProps) {
  const [activeStage, setActiveStage] = useState<StageId>('review');

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [5, -5]);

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
      {/* Subtle orbital rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-[36px] border border-white/10 opacity-50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-full border border-[#28C5E8]/30 bg-[#28C5E8]/10 blur-xl"
      />

      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative overflow-hidden rounded-3xl border border-white/18 bg-[#0E0B29]/75 p-4 sm:p-5 shadow-[0_30px_90px_rgba(8,7,25,0.75),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl"
      >
        {/* Mirrored NEAT gradient depth inside the glass card — zero extra WebGL contexts */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-45"
        >
          <NeatMirrorCanvas
            sourceCanvas={heroCanvas}
            cx={0.62}
            cy={0.42}
            zoom={1.8}
            fps={24}
            opacity={0.55}
            blurPx={34}
          />
        </div>

        <div className="relative z-10 space-y-4">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#8247FF]/40 bg-[#8247FF]/20 text-[#C4A8FF]">
                <FileText size={16} weight="duotone" />
              </div>
              <div>
                <div className="text-xs font-semibold text-white">
                  Annual Tech Symposium · MA-2026-4092
                </div>
                <div className="text-[11px] text-slate-300/80">
                  SAC Institutional Council · 3-Stage Chain
                </div>
              </div>
            </div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
              style={{
                borderColor: `${currentStage.accent}55`,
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

          {/* Interactive Lifecycle Pipeline: Request Created -> Under Review -> Approved */}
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
                      ? 'border-white/30 bg-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'border-white/10 bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Stage {stage.step}
                    </span>
                    {idx < 2 ? (
                      <Clock
                        size={13}
                        weight="bold"
                        style={{ color: isSelected ? stage.accent : '#94A3B8' }}
                      />
                    ) : (
                      <CheckCircle
                        size={13}
                        weight="bold"
                        style={{ color: isSelected ? stage.accent : '#94A3B8' }}
                      />
                    )}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-white">
                    {stage.label}
                  </div>
                  <div className="mt-1 text-[11px] leading-snug text-slate-300/80">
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

          {/* Floating Context Sub-Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/12 bg-[#080719]/65 p-3.5">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#28C5E8]">
                <Sparkle size={13} weight="bold" />
                <span>Stage Telemetry</span>
              </div>
              <div className="mt-1.5 text-xs font-medium text-white">
                {currentStage.label}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85">
                {currentStage.meta}
              </p>
            </div>

            <div className="rounded-2xl border border-white/12 bg-[#080719]/65 p-3.5">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#C4A8FF]">
                <ShieldCheck size={13} weight="bold" />
                <span>Cryptographic Guard</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs font-medium text-white">
                <Fingerprint size={15} className="text-[#28C5E8]" />
                <span>Mobile Biometric + RSA-PSS</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85">
                AES-256-GCM encrypted dossier ready for PDF export.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
