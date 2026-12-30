import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Buildings,
  Gear,
  Moon,
  Plus,
  SignOut,
  Sun,
  Users,
  X,
} from '@phosphor-icons/react';
import { BrandMark } from '../components/ui/BrandMark';
import { CustomSelect } from '../components/ui/CustomSelect';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { InvitationsDropdown } from '../components/ui/InvitationsDropdown';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { WorkspaceAmbientBackground } from '../components/ui/WorkspaceAmbientBackground';
import {
  parseSubscriptionLimitError,
  UpgradePromptModal,
} from '../components/ui/UpgradePromptModal';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import { prefetchOrgWorkspace } from '../lib/queryClient';
import type { SubscriptionLimitDetail } from '../types/models';

export function OrganizationHubPage() {
  const navigate = useNavigate();
  const {
    user,
    organizations,
    orgsLoading,
    orgsError,
    refreshOrganizations,
    personalSettings,
    updatePersonalSettings,
    logout,
  } = useAppState();

  const [mode, setMode] = useState<'create' | null>(null);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('Student Club');
  const [orgDesc, setOrgDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [limitError, setLimitError] = useState<SubscriptionLimitDetail | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orgName.trim().length < 2) {
      setFormError('Organization name must be at least 2 characters.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const created = await api.organizations.create({
        name: orgName.trim(),
        org_type: orgType,
        description: orgDesc.trim(),
      });
      await refreshOrganizations();
      setMode(null);
      setOrgName('');
      setOrgDesc('');
      navigate(`/org/${created.id}`);
    } catch (err) {
      const lim = parseSubscriptionLimitError(err);
      if (lim) {
        setMode(null);
        setLimitError(lim);
      } else {
        setFormError(err instanceof Error ? err.message : 'Failed to create organization.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] bg-[var(--canvas)] text-[var(--ink)]">
      <WorkspaceAmbientBackground />
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto max-w-6xl">
          <nav
            aria-label="Organization hub navigation"
            className="liquid-glass-strong relative flex h-16 items-center justify-between rounded-2xl px-4 sm:px-5"
          >
            <Link
              to="/"
              aria-label="Magic Approvals home"
              className="flex items-center gap-2.5 shrink-0 text-[var(--ink)]"
            >
              <BrandMark compact />
              <span className="text-sm font-semibold tracking-tight text-[var(--ink)]">
                Magic Approvals
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <InvitationsDropdown />
              <button
                type="button"
                onClick={() =>
                  updatePersonalSettings({
                    theme: personalSettings.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                aria-label={
                  personalSettings.theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                title={
                  personalSettings.theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)]/80 text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)] active:scale-[0.95]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {personalSettings.theme === 'dark' ? (
                    <motion.span
                      key="sun"
                      initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                      animate={{ rotate: 0, opacity: 1, scale: 1 }}
                      exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.18 }}
                      className="inline-flex"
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
                      className="inline-flex"
                    >
                      <Moon size={16} weight="duotone" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
              <Link
                to="/settings"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)]/85 px-3 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
              >
                <Gear size={15} />
                <span className="hidden sm:inline">Personal Settings</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)]/85 px-3 text-xs font-medium text-[var(--ink-secondary)] transition hover:text-[var(--danger)]"
              >
                <SignOut size={15} />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Signed in as {user?.full_name} · {user?.department}
            </p>
            <h1 className="mt-1 text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
              Organization Hub
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Select a student chapter, department, or council workspace to manage approvals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setFormError('');
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
            >
              <Plus size={16} weight="bold" />
              <span>Create Organization</span>
            </button>
          </div>
        </div>

        {orgsLoading ? (
          <CardGridSkeleton count={3} />
        ) : orgsError ? (
          <ErrorState
            title="Could not load organizations"
            message={orgsError}
            onRetry={() => void refreshOrganizations()}
          />
        ) : organizations.length === 0 ? (
          <EmptyState
            icon={<Buildings size={22} />}
            title="No organizations yet"
            description="Create your first organization workspace or accept an invitation token from an administrator."
            action={
              <button
                type="button"
                onClick={() => setMode('create')}
                className="h-9 rounded-xl bg-[var(--brand)] px-4 text-xs font-medium text-white hover:bg-[var(--brand-strong)]"
              >
                Create Organization
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {organizations.map((org) => (
              <Link
                key={org.id}
                to={`/org/${org.id}`}
                onMouseEnter={() => prefetchOrgWorkspace(org.id)}
                onFocus={() => prefetchOrgWorkspace(org.id)}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] hover:border-[var(--brand)]/45 hover:shadow-[var(--shadow-elevated)] transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-sm font-semibold text-[var(--brand)]">
                      {org.short_code}
                    </span>
                    <span className="rounded-full border border-[var(--line)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                      {org.current_user_role}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base font-semibold text-[var(--ink)] group-hover:text-[var(--brand)] transition-colors">
                      {org.name}
                    </h2>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      {org.org_type} · {org.institution}
                    </p>
                  </div>

                  {org.description && (
                    <p className="text-xs leading-relaxed text-[var(--ink-secondary)] line-clamp-2">
                      {org.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] tabular-nums">
                    <Users size={14} />
                    <span>{org.member_count} members</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--brand)]">
                    <span>Open</span>
                    <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {mode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Buildings size={18} className="text-[var(--brand)]" />
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Create Organization Workspace
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMode(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mt-3">
                <InlineError message={formError} />
              </div>
            )}

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="org-name"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Organization Name
                  </label>
                  <input
                    id="org-name"
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g., ACM Student Chapter"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="org-type"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Organization Type
                  </label>
                  <CustomSelect
                    id="org-type"
                    ariaLabel="Organization Type"
                    value={orgType}
                    onChange={setOrgType}
                    triggerClassName="h-10 rounded-xl px-3 text-sm"
                    options={[
                      { value: 'Student Club', label: 'Student Club' },
                      { value: 'Department', label: 'Department' },
                      { value: 'Institute Council', label: 'Institute Council' },
                    ]}
                  />
                </div>
                <div>
                  <label
                    htmlFor="org-desc"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Description
                  </label>
                  <textarea
                    id="org-desc"
                    rows={2}
                    value={orgDesc}
                    onChange={(e) => setOrgDesc(e.target.value)}
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setMode(null)}
                    className="h-9 rounded-lg border border-[var(--line)] px-3.5 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-9 rounded-lg bg-[var(--brand)] px-4 text-xs font-medium text-white disabled:opacity-60"
                  >
                    {submitting ? 'Creating...' : 'Create Workspace'}
                  </button>
                </div>
              </form>
          </div>
        </div>
      )}
      <UpgradePromptModal limitError={limitError} onClose={() => setLimitError(null)} />
    </div>
  );
}
