import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Buildings,
  Gear,
  Plus,
  SignIn,
  SignOut,
  Users,
  X,
} from '@phosphor-icons/react';
import { BrandMark } from '../components/ui/BrandMark';
import { useAppState } from '../context/AppStateContext';
import type { Organization } from '../types/models';

export function OrganizationHubPage() {
  const navigate = useNavigate();
  const { user, organizations, createOrganization, joinOrganization, logout } =
    useAppState();

  const [mode, setMode] = useState<'create' | 'join' | null>(null);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<Organization['type']>('Student Club');
  const [orgDesc, setOrgDesc] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) {
      setError('Organization name is required.');
      return;
    }
    const created = createOrganization(orgName, orgType, orgDesc);
    setMode(null);
    setOrgName('');
    setOrgDesc('');
    setError('');
    navigate(`/org/${created.id}`);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = joinOrganization(joinCode);
    if (!matched) {
      setError('No demo organization matched that code. Try "ACM", "ARS", or "CSE".');
      return;
    }
    setMode(null);
    setJoinCode('');
    setError('');
    navigate(`/org/${matched.id}`);
  };

  return (
    <div className="ambient-canvas min-h-[100dvh] text-[var(--ink)]">
      {/* Top Bar */}
      <header className="liquid-glass sticky top-0 z-30 border-b border-[var(--line)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              to="/settings"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Gear size={15} />
              <span className="hidden sm:inline">Personal Settings</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--danger)]"
            >
              <SignOut size={15} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Signed in as {user.name} · {user.department}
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
                setMode('join');
                setError('');
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <SignIn size={16} />
              <span>Join Organization</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setError('');
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
            >
              <Plus size={16} weight="bold" />
              <span>Create Organization</span>
            </button>
          </div>
        </div>

        {/* Organizations Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {organizations.map((org) => (
            <Link
              key={org.id}
              to={`/org/${org.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] hover:border-[var(--brand)]/45 hover:shadow-[var(--shadow-elevated)] transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-sm font-semibold text-[var(--brand)]">
                    {org.shortCode}
                  </span>
                  <span className="rounded-full border border-[var(--line)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                    {org.currentUserRole}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-semibold text-[var(--ink)] group-hover:text-[var(--brand)] transition-colors">
                    {org.name}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    {org.type} · {org.institution}
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {org.recentActivity}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] tabular-nums">
                  <Users size={14} />
                  <span>{org.memberCount} members</span>
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--brand)]">
                  <span>Open</span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>

      {/* Create / Join Modal */}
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
                  {mode === 'create'
                    ? 'Create Organization Workspace'
                    : 'Join Existing Organization'}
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

            {error && (
              <div className="mt-3 rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}

            {mode === 'create' ? (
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
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g., Design & Media Guild"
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
                  <select
                    id="org-type"
                    value={orgType}
                    onChange={(e) =>
                      setOrgType(e.target.value as Organization['type'])
                    }
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  >
                    <option value="Student Club">Student Club</option>
                    <option value="Department">Department</option>
                    <option value="Institute Council">Institute Council</option>
                  </select>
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
                    className="h-9 rounded-lg bg-[var(--brand)] px-4 text-xs font-medium text-white"
                  >
                    Create Workspace
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleJoin} className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="join-code"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Organization Code or Name
                  </label>
                  <input
                    id="join-code"
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="Try ACM, ARS, or CSE"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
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
                    className="h-9 rounded-lg bg-[var(--brand)] px-4 text-xs font-medium text-white"
                  >
                    Join Workspace
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
