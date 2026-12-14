import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check } from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { BrandMark } from '../components/ui/BrandMark';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import type { Organization, OrganizationSettings } from '../types/models';
import { getInitials } from '../utils/format';

export function OrganizationSettingsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { refreshOrganizations } = useAppState();

  const [org, setOrg] = useState<Organization | null>(null);
  const [orgSettings, setOrgSettings] = useState<OrganizationSettings | null>(null);
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  const loadSettings = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const [orgData, settingsData] = await Promise.all([
        api.organizations.get(orgId),
        api.organizations.getSettings(orgId),
      ]);
      setOrg(orgData);
      setOrgSettings(settingsData);
      setName(orgData.name);
      setInstitution(orgData.institution);
      setDescription(orgData.description);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load organization settings.'
      );
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    setSaveError('');
    try {
      await api.organizations.update(orgId, { name, institution, description });
      if (orgSettings) {
        await api.organizations.updateSettings(orgId, {
          require_digital_signature_on_approve:
            orgSettings.require_digital_signature_on_approve,
          encrypt_confidential_documents:
            orgSettings.encrypt_confidential_documents,
        });
      }
      await refreshOrganizations();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save settings.'
      );
    }
  };

  return (
    <AppShell>
      {loading ? (
        <CardGridSkeleton count={2} />
      ) : error ? (
        <ErrorState
          title="Unable to load organization settings"
          message={error}
          onRetry={() => void loadSettings()}
        />
      ) : org ? (
        <div className="max-w-3xl space-y-6">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
              Organization Settings
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Configure profile, cryptographic security, and workflow template for {org.name}.
            </p>
          </div>

          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4"
          >
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Organization Profile & Security
            </h2>

            {saveError && <InlineError message={saveError} />}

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

            {orgSettings && (
              <div className="space-y-3 border-t border-[var(--line)] pt-4">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[var(--ink)]">
                      RSA-PSS Digital Signatures on Approval
                    </div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      Cryptographically sign every approved stage.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={orgSettings.require_digital_signature_on_approve}
                    onChange={(e) =>
                      setOrgSettings({
                        ...orgSettings,
                        require_digital_signature_on_approve: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[var(--ink)]">
                      Encrypt Confidential Documents (AES-256-GCM)
                    </div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      Wrap document keys with RSA-OAEP before storing in S3.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={orgSettings.encrypt_confidential_documents}
                    onChange={(e) =>
                      setOrgSettings({
                        ...orgSettings,
                        encrypt_confidential_documents: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                </label>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              {saved ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
                  <Check size={14} weight="bold" />
                  Settings saved
                </span>
              ) : (
                <span className="text-xs text-[var(--ink-muted)]">
                  Code: {org.short_code}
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
            <ol className="mt-3 space-y-2">
              {org.workflow_template.map((stage, idx) => (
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
      ) : null}
    </AppShell>
  );
}

export function PersonalSettingsPage() {
  const { user, setUser, personalSettings, updatePersonalSettings } =
    useAppState();
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const updated = await api.users.updateMe({
        full_name: fullName.trim(),
        department: department.trim(),
      });
      setUser(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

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
            Manage your account profile and display preferences.
          </p>
        </div>

        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4"
        >
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand)] text-sm font-semibold text-white">
              {getInitials(user?.full_name ?? 'U')}
            </span>
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">
                {user?.full_name}
              </div>
              <div className="text-xs text-[var(--ink-secondary)]">
                {user?.email}
              </div>
            </div>
          </div>

          {error && <InlineError message={error} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prof-name"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label
                htmlFor="prof-dept"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Department
              </label>
              <input
                id="prof-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
                <Check size={14} weight="bold" />
                Profile updated
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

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
        </section>
      </main>
    </div>
  );
}
