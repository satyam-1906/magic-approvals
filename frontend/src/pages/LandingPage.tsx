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
  const { isAuthenticated } = useAppState();

  return (
    <div className="ambient-canvas min-h-[100dvh] text-[var(--ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--line)]/70 bg-[var(--surface-glass)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/pricing"
              className="inline-flex h-9 items-center rounded-xl px-3 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
            >
              Pricing
            </Link>
            {isAuthenticated ? (
              <Link
                to="/org"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] transition"
              >
                <span>Open Workspaces</span>
                <ArrowRight size={14} weight="bold" />
              </Link>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24">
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
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)]/80 px-3 py-1 text-xs font-medium text-[var(--ink-secondary)]">
                <span>For student organizations, faculty & campus administration</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-semibold tracking-tight leading-[1.08] text-[var(--ink)]">
                Every approval. One clear thread.
              </h1>

              <p className="max-w-[44ch] text-base leading-relaxed text-[var(--ink-secondary)]">
                Replace scattered emails, PDFs, and signature chases with one structured case file—connecting source documents, requirements, and cryptographically signed decisions.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={isAuthenticated ? '/org' : '/register'}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-medium text-white hover:bg-[var(--brand-strong)] active:scale-[0.98] transition"
                >
                  <span>{isAuthenticated ? 'Go to Workspaces' : 'Get Started'}</span>
                  <ArrowRight size={15} weight="bold" />
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] active:scale-[0.98] transition"
                  >
                    <span>Sign In</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="liquid-glass rounded-2xl p-3 sm:p-4">
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--brand)]">
                        WORKFLOW
                      </span>
                      <span className="text-sm font-semibold text-[var(--ink)]">
                        Institutional Event Approval Thread
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--brand)]">
                      <Clock size={12} weight="bold" />
                      Under Review
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
                    <div className="md:col-span-7 p-4 space-y-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                        Structured Requirements
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2">
                          <div>
                            <div className="font-medium text-[var(--ink)]">
                              Logistical Allocation
                            </div>
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              Venue, AV, Security
                            </div>
                          </div>
                          <span className="rounded-md bg-[var(--success-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--success)]">
                            Satisfied
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2">
                          <div>
                            <div className="font-medium text-[var(--ink)]">
                              Financial Estimate
                            </div>
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              Itemized budget & funding
                            </div>
                          </div>
                          <span className="rounded-md bg-[var(--info-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--info)]">
                            Identified
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2">
                          <div>
                            <div className="font-medium text-[var(--ink)]">
                              Administrative Clearance
                            </div>
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              Compliance & permissions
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
                          RSA-PSS Signed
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

      <section className="border-t border-[var(--line)] bg-[var(--surface)]/75 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink)]">
              Designed for institutional clarity
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Every stakeholder sees the same encrypted source document, structured requirements, and verifiable decision history.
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
                Store confidential proposals privately in AWS S3 with envelope encryption alongside a structured summary.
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
                Separate logistical, financial, and administrative items with source citations and live status tracking.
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
                Follow each sign-off in a live vertical stepper with cryptographically verifiable RSA-PSS signatures.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--line)] py-8 text-xs text-[var(--ink-muted)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span>Magic Approvals — Institutional Approval Workflow Platform</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/pricing" className="hover:text-[var(--ink)]">
              Pricing
            </Link>
            <Link to="/terms-of-service" className="hover:text-[var(--ink)]">
              Terms of Service
            </Link>
            <Link to="/subscription-policy" className="hover:text-[var(--ink)]">
              Subscription Policy
            </Link>
            <Link to="/refund-policy" className="hover:text-[var(--ink)]">
              Refund Policy
            </Link>
            <Link to="/privacy-policy" className="hover:text-[var(--ink)]">
              Privacy Policy
            </Link>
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
