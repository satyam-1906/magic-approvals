import { useCallback, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  Cpu,
  Fingerprint,
  GitBranch,
  LockKey,
  Moon,
  ShieldCheck,
  Stack,
  Sun,
  UsersThree,
} from '@phosphor-icons/react';
import {
  ExtractionPipelineDiagram,
  PasscodeSigningDiagram,
  PlatformArchitectureDiagram,
  WorkflowStateDiagram,
} from '../components/docs/ArchitectureDiagrams';
import type { LandingTheme } from '../components/landing/neatConfigs';
import { BrandMark } from '../components/ui/BrandMark';
import { useAppState } from '../context/AppStateContext';

const DOCS_LIGHT_VARS = {
  '--canvas': '#F5F7FA',
  '--surface': '#FFFFFF',
  '--surface-subtle': '#F8FAFC',
  '--surface-glass': 'rgba(255, 255, 255, 0.76)',
  '--surface-glass-strong': 'rgba(255, 255, 255, 0.88)',
  '--ink': '#17212B',
  '--ink-secondary': '#526170',
  '--ink-muted': '#7C8996',
  '--line': '#E4EAF0',
  '--line-strong': '#D5DEE7',
  '--brand': '#3457D5',
  '--brand-strong': '#2646B8',
  '--brand-soft': '#EAF0FF',
  '--success': '#16845B',
  '--success-soft': '#E8F6EF',
  '--danger': '#C3444D',
  '--danger-soft': '#FCECEE',
  '--glass-border': 'rgba(255, 255, 255, 0.78)',
  '--glass-shadow': '0 10px 30px rgba(23, 33, 43, 0.06)',
  '--shadow-card': '0 1px 2px rgba(23, 33, 43, 0.04)',
} as CSSProperties;

const DOCS_DARK_VARS = {
  '--canvas': '#000000',
  '--surface': '#0A0A0D',
  '--surface-subtle': '#121216',
  '--surface-glass': 'rgba(10, 10, 13, 0.78)',
  '--surface-glass-strong': 'rgba(14, 14, 18, 0.88)',
  '--ink': '#F5F7FA',
  '--ink-secondary': '#A1A8B3',
  '--ink-muted': '#6E7681',
  '--line': '#1D1D24',
  '--line-strong': '#2B2B34',
  '--brand': '#8EA7FF',
  '--brand-strong': '#6D8BFF',
  '--brand-soft': 'rgba(142, 167, 255, 0.14)',
  '--success': '#34B883',
  '--success-soft': 'rgba(52, 184, 131, 0.14)',
  '--danger': '#EB6E77',
  '--danger-soft': 'rgba(235, 110, 119, 0.14)',
  '--glass-border': 'rgba(255, 255, 255, 0.1)',
  '--glass-shadow': '0 14px 36px rgba(0, 0, 0, 0.55)',
  '--shadow-card': '0 1px 2px rgba(0, 0, 0, 0.4)',
} as CSSProperties;

const SECTIONS = [
  { id: 'architecture', label: '1. Platform Architecture', Icon: Stack },
  { id: 'authentication', label: '2. Auth & Onboarding', Icon: ShieldCheck },
  { id: 'organizations', label: '3. Orgs, RBAC & Invites', Icon: UsersThree },
  { id: 'workflow', label: '4. Approval Workflow Engine', Icon: GitBranch },
  { id: 'ai-extraction', label: '5. AI Document Extraction', Icon: Cpu },
  { id: 'passcode-signing', label: '6. Passcode & RSA-PSS', Icon: Fingerprint },
  { id: 'encryption-deletion', label: '7. Encryption & Privacy', Icon: LockKey },
  { id: 'calendar-billing', label: '8. Calendar, Push & Billing', Icon: CalendarBlank },
] as const;

const STORAGE_KEY = 'ma_landing_theme';

export function DocsPage() {
  const { isAuthenticated } = useAppState();
  const [theme, setTheme] = useState<LandingTheme>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: LandingTheme = prev === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      style={theme === 'dark' ? DOCS_DARK_VARS : DOCS_LIGHT_VARS}
      className="min-h-[100dvh] bg-[var(--canvas)] text-[var(--ink)] transition-colors duration-300"
    >
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto max-w-7xl">
          <nav
            aria-label="Documentation navigation"
            className="liquid-glass-strong flex h-16 items-center justify-between rounded-2xl px-4 sm:px-5"
          >
            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="flex items-center gap-2.5 text-[var(--ink)]"
                aria-label="Magic Approvals home"
              >
                <BrandMark compact />
                <span className="text-sm font-semibold tracking-tight">Magic Approvals</span>
              </Link>
              <span className="hidden sm:inline-flex rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand)]">
                Technical Brief
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)]/80 px-3 text-xs font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink)]"
              >
                <ArrowLeft size={14} />
                <span className="hidden sm:inline">Back to Home</span>
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)]/80 text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {theme === 'dark' ? (
                    <motion.span
                      key="sun"
                      initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                      animate={{ rotate: 0, opacity: 1, scale: 1 }}
                      exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.18 }}
                    >
                      <Sun size={16} weight="duotone" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="moon"
                      initial={{ rotate: 60, opacity: 0, scale: 0.7 }}
                      animate={{ rotate: 0, opacity: 1, scale: 1 }}
                      exit={{ rotate: -60, opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.18 }}
                    >
                      <Moon size={16} weight="duotone" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>

              <Link
                to={isAuthenticated ? '/org' : '/register'}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--brand-strong)]"
              >
                <span>{isAuthenticated ? 'Workspaces' : 'Get Started'}</span>
                <ArrowRight size={13} weight="bold" />
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3 pb-10 border-b border-[var(--line)]">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl lg:text-5xl">
            Technical Architecture Brief
          </h1>
          <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
            A section-by-section engineering overview of how Magic Approvals orchestrates institutional workflows, AI document parsing, 6-digit reviewer passcode verification, cryptographic signing, and encrypted storage.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Sticky Section Index */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
              <div className="px-2 pb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Sections
              </div>
              <nav aria-label="Technical brief sections" className="space-y-1">
                {SECTIONS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => scrollTo(id)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--brand)]"
                  >
                    <Icon size={15} className="shrink-0 text-[var(--brand)]" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </aside>

          {/* Main Brief Content */}
          <div className="lg:col-span-9 space-y-12">
            <section id="architecture" className="scroll-mt-24 space-y-4">
              <h2 className="text-2xl font-semibold tracking-tight">
                1. Platform Architecture &amp; Client-Server Topology
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                Magic Approvals runs as a unified multi-platform system serving Web, Android, and iOS clients from a single modular application core. The web workspace is built with React, TypeScript, Vite, and Tailwind CSS using TanStack Query for resilient server-state caching and Motion for fluid transitions. The native mobile app runs on React Native and Expo with hardware-backed SecureStore, native Reanimated physics, and background push notifications.
              </p>
              <PlatformArchitectureDiagram />
            </section>

            <section id="authentication" className="scroll-mt-24 space-y-4 border-t border-[var(--line)] pt-10">
              <h2 className="text-2xl font-semibold tracking-tight">
                2. Authentication, Session Security &amp; Age-Gated Onboarding
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2">
                  <h3 className="text-sm font-semibold">Argon2id &amp; Rotating Sessions</h3>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    User credentials are hashed with Argon2id. Authenticated sessions pair short-lived signed access tokens with 30-day rotating refresh tokens stored in HttpOnly cookies on web and encrypted SecureStore on mobile.
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2">
                  <h3 className="text-sm font-semibold">Web OAuth &amp; 18+ Verification Gate</h3>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Both standard registration and Google OAuth enforce Date of Birth verification confirming the user is at least 18 years old. OAuth sign-ups also prompt for a local password before entering the workspace.
                  </p>
                </div>
              </div>
            </section>

            <section id="organizations" className="scroll-mt-24 space-y-4 border-t border-[var(--line)] pt-10">
              <h2 className="text-2xl font-semibold tracking-tight">
                3. Multi-Tenant Organizations, RBAC &amp; Team Invitations
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                Every user can belong to multiple institutional workspaces—such as student clubs, academic departments, or administrative councils. Authorization is enforced server-side on every action through customizable access categories rather than static role checks. Administrators can invite individuals or bulk-onboard groups under a shared access category, and recipients accept or reject invitations directly inside the web or mobile app.
              </p>
            </section>

            <section id="workflow" className="scroll-mt-24 space-y-4 border-t border-[var(--line)] pt-10">
              <h2 className="text-2xl font-semibold tracking-tight">
                4. Approval Workflow Engine &amp; State Machine
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                Each approval request acts as a persistent case file linking source documents, categorized requirements, threaded comments, and sequential or parallel reviewer stages. Decision buttons are restricted strictly to the currently active reviewer. Once fully approved, the request locks permanently—only the owner or an organization administrator can cancel it with a mandatory reason, triggering stakeholder notifications. When an approval category enables a Post-Event Report, a dedicated report upload stage remains inactive until the event date and, once submitted by the owner, follows the same passcode-verified Accept, Reject, or Request Changes review flow before transitioning the approval to Completed.
              </p>
              <WorkflowStateDiagram />
            </section>

            <section id="ai-extraction" className="scroll-mt-24 space-y-4 border-t border-[var(--line)] pt-10">
              <h2 className="text-2xl font-semibold tracking-tight">
                5. AI Document Extraction Pipeline (Gemini VLM)
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                Uploaded PDFs and images are analyzed by Google Gemini Vision-Language Models using automatic model rotation across primary and fallback models. Strict system instructions extract only facts explicitly present in the document into Logistical, Financial, and Administrative requirement schemas—explicitly excluding handwritten or digital signature blocks—and only autofill fields the user has left blank.
              </p>
              <ExtractionPipelineDiagram />
            </section>

            <section id="passcode-signing" className="scroll-mt-24 space-y-4 border-t border-[var(--line)] pt-10">
              <h2 className="text-2xl font-semibold tracking-tight">
                6. 6-Digit Reviewer Passcode &amp; RSA-PSS Digital Signatures
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                During workspace onboarding, every user creates a personal 6-digit reviewer passcode, which is hashed with Argon2id and stored securely. Every approve, reject, and change-request action across all organizations requires entering this 6-digit passcode on web or mobile before the backend seals the canonical decision payload with an RSA-PSS digital signature. Users can reset their reviewer passcode in Personal Settings after verifying their account password. Authorized reviewers, owners, and admins can export a unified PDF dossier containing the source document, attachments, comments, and saved reviewer signature images.
              </p>
              <PasscodeSigningDiagram />
            </section>

            <section id="encryption-deletion" className="scroll-mt-24 space-y-4 border-t border-[var(--line)] pt-10">
              <h2 className="text-2xl font-semibold tracking-tight">
                7. Envelope Encryption &amp; Privacy-Preserving Account Deletion
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2">
                  <h3 className="text-sm font-semibold">AES-256-GCM + RSA-OAEP</h3>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Confidential approval attachments are encrypted with per-document AES-256-GCM keys wrapped via RSA-OAEP before storage, ensuring raw object storage never holds plaintext sensitive files.
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2">
                  <h3 className="text-sm font-semibold">Instant Anonymization &amp; 180-Day Legal Hold</h3>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Account deletion verifies admin handoff and password, immediately anonymizes PII into a tombstone user row, revokes all sessions/push tokens, and preserves cryptographic signature verifiability while a scheduled worker purges the restricted legal retention record after 180 days.
                  </p>
                </div>
              </div>
            </section>

            <section id="calendar-billing" className="scroll-mt-24 space-y-4 border-t border-[var(--line)] pt-10 pb-8">
              <h2 className="text-2xl font-semibold tracking-tight">
                8. Shared Calendar, Push Notifications &amp; Subscription Billing
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                Fully approved events are automatically plotted on each organization&apos;s shared calendar. Mobile push notifications deliver alerts for invitations, approval updates, and new uploads when the app is inactive, respecting per-category user preferences. Account-owned Razorpay subscriptions scale four workspace capacity limits (organizations owned, team members, workflows, and monthly approvals) while keeping all security, AI, and signature features unlocked on every tier.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
