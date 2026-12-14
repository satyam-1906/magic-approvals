import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { UserPlus, Users, X } from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { useAppState } from '../context/AppStateContext';
import type { Membership, UserRole } from '../types/models';

const CATEGORIES: ('All' | Membership['category'])[] = [
  'All',
  'Administrators',
  'Faculty',
  'Reviewers',
  'Club Members',
];

export function OrganizationTeamPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { organizations, memberships, inviteMember } = useAppState();

  const activeOrg =
    organizations.find((o) => o.id === orgId) ?? organizations[0];

  const [categoryFilter, setCategoryFilter] = useState<
    'All' | Membership['category']
  >('All');
  const [inviteOpen, setInviteOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Student Member');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [error, setError] = useState('');

  const orgMembers = memberships.filter(
    (m) =>
      m.orgId === activeOrg.id &&
      (categoryFilter === 'All' || m.category === categoryFilter)
  );

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim().includes('@')) {
      setError('Please provide a valid name and institutional email.');
      return;
    }
    inviteMember(activeOrg.id, name, email, role, department);
    setInviteOpen(false);
    setName('');
    setEmail('');
    setError('');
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
              Administrators, faculty coordinators, reviewers, and members of {activeOrg.name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
          >
            <UserPlus size={16} weight="bold" />
            <span>Invite Member</span>
          </button>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`h-8 rounded-full px-3.5 text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'bg-[var(--brand)] text-white'
                  : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {orgMembers.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="No members in this category"
            description="Switch category filters or invite a new member to this organization."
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
                    <th className="px-5 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {orgMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-[var(--surface-subtle)]/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-semibold text-[var(--brand)]">
                            {m.initials}
                          </span>
                          <div>
                            <div className="font-semibold text-[var(--ink)]">
                              {m.name}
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
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            m.status === 'Active'
                              ? 'bg-[var(--success-soft)] text-[var(--success)]'
                              : m.status === 'Pending Invite'
                                ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                                : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)]'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs tabular-nums text-[var(--ink-muted)]">
                        {m.joinedAt}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Invite Member (Demo)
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

            {error && (
              <div className="mt-3 rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}

            <form onSubmit={handleInvite} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="inv-name"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="inv-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                >
                  <option value="Student Member">Student Member</option>
                  <option value="Club President">Club President</option>
                  <option value="Faculty Coordinator">Faculty Coordinator</option>
                  <option value="Department HOD">Department HOD</option>
                  <option value="Dean Administration">Dean Administration</option>
                  <option value="Finance Officer">Finance Officer</option>
                  <option value="Administrator">Administrator</option>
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
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Note: No real email is sent in this frontend-only iteration. The invite is recorded in local state.
              </p>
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
                  className="h-9 rounded-lg bg-[var(--brand)] px-4 text-xs font-medium text-white"
                >
                  Send Demo Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
