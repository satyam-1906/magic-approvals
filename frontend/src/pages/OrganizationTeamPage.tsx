import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Trash, UserPlus, Users, X } from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import type { OrganizationMember } from '../types/models';
import { getInitials } from '../utils/format';

const ROLES = [
  'Student Member',
  'Club President',
  'Faculty Coordinator',
  'Department HOD',
  'Dean Administration',
  'Finance Officer',
  'Administrator',
];

export function OrganizationTeamPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { user, organizations } = useAppState();
  const activeOrg = organizations.find((o) => o.id === orgId);

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Student Member');
  const [department, setDepartment] = useState('');
  const [inviting, setInviting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadMembers = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.organizations.listMembers(orgId);
      setMembers(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load organization members.'
      );
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    if (!email.trim().includes('@')) {
      setFormError('Please enter a valid institutional email.');
      return;
    }
    setInviting(true);
    setFormError('');
    try {
      await api.organizations.invite(orgId, {
        email: email.trim(),
        role,
        department: department.trim() || 'General',
      });
      setInviteOpen(false);
      setInviteNotice(`Invitation queued for ${email.trim()}.`);
      setEmail('');
      setDepartment('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to send invitation.'
      );
    } finally {
      setInviting(false);
    }
  };

  const handleRemove = async (memberId: string) => {
    if (!orgId) return;
    setActionError(null);
    try {
      await api.organizations.removeMember(orgId, memberId);
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to remove member.'
      );
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
              Organization Team
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Members and reviewers {activeOrg ? `for ${activeOrg.name}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setInviteOpen(true);
              setFormError('');
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
          >
            <UserPlus size={16} weight="bold" />
            <span>Invite Member</span>
          </button>
        </div>

        {inviteNotice && (
          <div className="rounded-xl bg-[var(--success-soft)] px-4 py-2.5 text-xs font-medium text-[var(--success)]">
            {inviteNotice}
          </div>
        )}
        {actionError && <InlineError message={actionError} />}

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : error ? (
          <ErrorState
            title="Unable to load team members"
            message={error}
            onRetry={() => void loadMembers()}
          />
        ) : members.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="No members found"
            description="Invite members or reviewers to collaborate in this organization."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--line)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {members.map((m) => (
                    <tr key={m.id} className="hover:bg-[var(--surface-subtle)]/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-semibold text-[var(--brand)]">
                            {getInitials(m.full_name)}
                          </span>
                          <div>
                            <div className="font-semibold text-[var(--ink)]">
                              {m.full_name}
                            </div>
                            <div className="text-xs text-[var(--ink-muted)]">
                              {m.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[var(--ink)]">
                        {m.role}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--ink-secondary)]">
                        {m.department}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full bg-[var(--success-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--success)]">
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-[var(--ink-muted)]">
                        {new Date(m.joined_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {m.user_id !== user?.id && (
                          <button
                            type="button"
                            onClick={() => void handleRemove(m.id)}
                            aria-label={`Remove ${m.full_name}`}
                            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] transition-colors"
                          >
                            <Trash size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Invite Organization Member
              </h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[var(--ink-muted)]"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mt-3">
                <InlineError message={formError} />
              </div>
            )}

            <form onSubmit={handleInvite} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="inv-email"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Institutional Email
                </label>
                <input
                  id="inv-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@institute.edu.in"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label
                  htmlFor="inv-role"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Role
                </label>
                <select
                  id="inv-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="inv-dept"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Department
                </label>
                <input
                  id="inv-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Computer Science & Engineering"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="h-9 rounded-lg border border-[var(--line)] px-3.5 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="h-9 rounded-lg bg-[var(--brand)] px-4 text-xs font-medium text-white disabled:opacity-60"
                >
                  {inviting ? 'Sending...' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
