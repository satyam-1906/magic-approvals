import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowCounterClockwise, Check } from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { BrandMark } from '../components/ui/BrandMark';
import { useAppState } from '../context/AppStateContext';

export function OrganizationSettingsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { organizations, updateOrganization } = useAppState();
  const activeOrg =
    organizations.find((o) => o.id === orgId) ?? organizations[0];

  const [name, setName] = useState(activeOrg.name);
  const [institution, setInstitution] = useState(activeOrg.institution);
  const [description, setDescription] = useState(activeOrg.description);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateOrganization(activeOrg.id, { name, institution, description });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
            Organization Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Configure profile and default approval routing for {activeOrg.name}.
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4"
        >
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Organization Profile
          </h2>

          <div>
            <label
              htmlFor="org-set-name"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
            >
              Organization Name
            </label>
            <input
              id="org-set-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="org-set-inst"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
            >
              Parent Institution
            </label>
            <input
              id="org-set-inst"
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="org-set-desc"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
            >
              Description
            </label>
            <textarea
              id="org-set-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
                <Check size={14} weight="bold" />
                Saved to local demo state
              </span>
            ) : (
              <span className="text-xs text-[var(--ink-muted)]">
                Code: {activeOrg.shortCode}
              </span>
            )}
            <button
              type="submit"
              className="h-9 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
            >
              Save Changes
            </button>
          </div>
        </form>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Default Approval Workflow Chain
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            Standard institutional sign-off sequence applied to new requests in this organization.
          </p>
          <ol className="mt-3 space-y-2">
            {activeOrg.workflowTemplate.map((stage, idx) => (
              <li
                key={idx}
                className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--ink)]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[11px] font-semibold tabular-nums text-[var(--brand)]">
                  {idx + 1}
                </span>
                <span>{stage}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </AppShell>
  );
}

export function PersonalSettingsPage() {
  const {
    user,
    personalSettings,
    updatePersonalSettings,
    resetDemoState,
  } = useAppState();
  const [resetMsg, setResetMsg] = useState(false);

  return (
    <div className="ambient-canvas min-h-[100dvh] text-[var(--ink)]">
      <header className="liquid-glass sticky top-0 z-30 border-b border-[var(--line)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/org" aria-label="Back to Organization Hub">
            <BrandMark />
          </Link>
          <Link
            to="/org"
            className="h-9 inline-flex items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            Back to Organization Hub
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
            Personal Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Manage your demo profile, display theme, and notification preferences.
          </p>
        </div>

        {/* Profile */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            User Profile
          </h2>
          <div className="mt-4 flex items-center gap-4">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold text-white"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.initials}
            </span>
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">
                {user.name}
              </div>
              <div className="text-xs text-[var(--ink-secondary)]">
                {user.email} · {user.role}
              </div>
              <div className="text-xs text-[var(--ink-muted)]">
                {user.department}
              </div>
            </div>
          </div>
        </section>

        {/* Display Preferences */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Display Preferences
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[var(--ink)]">
                Color Theme
              </div>
              <div className="text-xs text-[var(--ink-secondary)]">
                Light theme is the default institutional workspace.
              </div>
            </div>
            <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-1">
              {(['light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updatePersonalSettings({ theme: mode })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                    personalSettings.theme === mode
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 pt-2 border-t border-[var(--line)] cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[var(--ink)]">
                In-App Decision Banners
              </div>
              <div className="text-xs text-[var(--ink-secondary)]">
                Show confirmation banners after simulated reviewer actions.
              </div>
            </div>
            <input
              type="checkbox"
              checked={personalSettings.inAppDecisions}
              onChange={(e) =>
                updatePersonalSettings({ inAppDecisions: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--brand)]"
            />
          </label>
        </section>

        {/* Demo Data Reset */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Reset Local Demo State
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Restore the initial Annual Tech Symposium 2026 dossier, comments, and workflow steps.
            </p>
            {resetMsg && (
              <p className="mt-1.5 text-xs font-medium text-[var(--success)]">
                Demo state restored.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              resetDemoState();
              setResetMsg(true);
              setTimeout(() => setResetMsg(false), 2500);
            }}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <ArrowCounterClockwise size={14} />
            <span>Reset Demo Data</span>
          </button>
        </section>
      </main>
    </div>
  );
}
