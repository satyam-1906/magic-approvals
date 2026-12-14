import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  FileText,
  GitBranch,
  ListChecks,
} from '@phosphor-icons/react';
import { BrandMark } from '../components/ui/BrandMark';
import { useAppState } from '../context/AppStateContext';

export function LandingPage() {
  const { demoLogin } = useAppState();

  return (
    <div className="ambient-canvas min-h-[100dvh] text-[var(--ink)]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)]/70 bg-[var(--surface-glass)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="inline-flex h-9 items-center rounded-xl px-3.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] active:scale-[0.98] transition"
            >
              <span>Get Started</span>
              <ArrowRight size={14} weight="bold" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24">
        {/* Subtle ambient gradient wash */}
        <div
          aria-hidden="true"
          className="landing-ambient-blob pointer-events-none absolute -top-24 right-0 h-[420px] w-[520px] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 40% 40%, rgba(98, 201, 194, 0.35), rgba(154, 140, 242, 0.25) 55%, transparent 75%)',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)]/80 px-3 py-1 text-xs font-medium text-[var(--ink-secondary)]">
                <span>For student organizations, faculty & campus administration</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-semibold tracking-tight leading-[1.08] text-[var(--ink)]">
                Every approval. One clear thread.
              </h1>

              <p className="max-w-[44ch] text-base leading-relaxed text-[var(--ink-secondary)]">
                Replace scattered emails, PDFs, and signature chases with one structured case file—connecting source documents, requirements, and reviewer decisions.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-medium text-white hover:bg-[var(--brand-strong)] active:scale-[0.98] transition"
                >
                  <span>Get Started</span>
                  <ArrowRight size={15} weight="bold" />
                </Link>
                <Link
                  to="/org/org_acm_tech/approvals/apr_symposium_2026"
                  onClick={() => demoLogin()}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] active:scale-[0.98] transition"
                >
                  <span>Explore Sample Dossier</span>
                </Link>
              </div>
            </div>

            {/* Right: Authentic Product Preview */}
            <div className="lg:col-span-7">
              <div className="liquid-glass rounded-2xl p-3 sm:p-4">
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden shadow-xs">
                  {/* Preview Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--brand)]">
                        MA-2026-0418
                      </span>
                      <span className="text-sm font-semibold text-[var(--ink)]">
                        Annual Tech Symposium 2026
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--brand)]">
                      <Clock size={12} weight="bold" />
                      Under Review
                    </span>
                  </div>

                  {/* Preview Body */}
                  <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
                    <div className="md:col-span-7 p-4 space-y-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                        Extracted Requirements
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2">
                          <div>
                            <div className="font-medium text-[var(--ink)]">
                              Main Auditorium (450 seats)
                            </div>
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              Logistical · Page 2
                            </div>
                          </div>
                          <span className="rounded-md bg-[var(--success-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--success)]">
                            Satisfied
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2">
                          <div>
                            <div className="font-medium text-[var(--ink)]">
                              Total Budget · ₹2,15,500
                            </div>
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              Financial · Page 3
                            </div>
                          </div>
                          <span className="rounded-md bg-[var(--info-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--info)]">
                            Identified
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2">
                          <div>
                            <div className="font-medium text-[var(--ink)]">
                              Guest Wi-Fi SSID (#IT-884)
                            </div>
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              Logistical · Page 2
                            </div>
                          </div>
                          <span className="rounded-md bg-[var(--warning-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--warning)]">
                            Needs Confirmation
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-5 bg-[var(--surface-subtle)]/60 p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[var(--ink)]">
                          Approval Route
                        </span>
                        <span className="font-medium tabular-nums text-[var(--brand)]">
                          3 of 6
                        </span>
                      </div>
                      <ul className="space-y-2.5 text-xs">
                        <li className="flex items-center gap-2 text-[var(--ink-secondary)]">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--success)] text-white">
                            <Check size={11} weight="bold" />
                          </span>
                          <span>Club President</span>
                        </li>
                        <li className="flex items-center gap-2 text-[var(--ink-secondary)]">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--success)] text-white">
                            <Check size={11} weight="bold" />
                          </span>
                          <span>Faculty Coordinator</span>
                        </li>
                        <li className="flex items-center gap-2 text-[var(--ink-secondary)]">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--success)] text-white">
                            <Check size={11} weight="bold" />
                          </span>
                          <span>Department HOD</span>
                        </li>
                        <li className="flex items-center gap-2 font-semibold text-[var(--brand)]">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand)] text-white">
                            <Clock size={11} weight="bold" />
                          </span>
                          <span>Dean Administration</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Core Ideas */}
      <section className="border-t border-[var(--line)] bg-[var(--surface)]/75 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink)]">
              Designed for institutional clarity
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Every stakeholder sees the same source document, the same structured requirements, and the exact stage of review.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <FileText size={20} weight="duotone" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[var(--ink)]">
                Understand every document
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Keep the original event proposal beside a concise, structured summary so reviewers never hunt through pages for basic facts.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <ListChecks size={20} weight="duotone" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[var(--ink)]">
                Organize every requirement
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Separate logistical, financial, and administrative items with explicit source citations and honest flagging of missing details.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <GitBranch size={20} weight="duotone" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[var(--ink)]">
                Track every approval
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Follow each sign-off from Club President to Finance and Registrar in a live vertical stepper with formal decision history.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--line)] py-8 text-xs text-[var(--ink-muted)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span>Magic Approvals — Frontend Iteration 1 (Interactive Demo)</span>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-[var(--ink)]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[var(--ink)]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
