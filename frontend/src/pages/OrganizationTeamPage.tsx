import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Check,
  SlidersHorizontal,
  Trash,
  UserPlus,
  Users,
  X,
} from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import type {
  AccessCategory,
  OrganizationInvitation,
  OrganizationMember,
  PermissionDefinition,
} from '../types/models';
import { getInitials } from '../utils/format';

export function OrganizationTeamPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { user, organizations } = useAppState();
  const activeOrg = organizations.find((o) => o.id === orgId);

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [catalog, setCatalog] = useState<PermissionDefinition[]>([]);
  const [categories, setCategories] = useState<AccessCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [roleName, setRoleName] = useState('');
  const [department, setDepartment] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Member');
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [saveAsCategory, setSaveAsCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [inviting, setInviting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadTeamData = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const [memberList, accessData, invList] = await Promise.all([
        api.organizations.listMembers(orgId),
        api.organizations.getAccessCatalog(orgId),
        api.organizations.listInvitations(orgId),
      ]);
      setMembers(memberList);
      setCatalog(accessData.catalog);
      setCategories(accessData.categories);
      setInvitations(invList);
      const defaultCat =
        accessData.categories.find((c) => c.name === 'Member') ??
        accessData.categories[0];
      if (defaultCat) {
        setSelectedCategory(defaultCat.name);
        setSelectedPerms(defaultCat.permissions);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load organization team.'
      );
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void loadTeamData();
  }, [loadTeamData]);

  const groupedCatalog = useMemo(() => {
    const map = new Map<string, PermissionDefinition[]>();
    for (const item of catalog) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [catalog]);

  const handleSelectCategory = (cat: AccessCategory) => {
    setSelectedCategory(cat.name);
    setSelectedPerms(cat.permissions);
    setIsAdvanced(false);
    setSaveAsCategory(false);
  };

  const handleOpenAdvanced = () => {
    setIsAdvanced(true);
    setSelectedCategory('Custom');
  };

  const togglePerm = (key: string) => {
    setSelectedPerms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const parseEmails = (raw: string) =>
    Array.from(
      new Set(
        raw
          .split(/[\s,;]+/)
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean)
      )
    );

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    const parsedEmails = parseEmails(email);
    const invalidEmails = parsedEmails.filter((em) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em));
    if (parsedEmails.length === 0 || invalidEmails.length > 0) {
      setFormError(
        invalidEmails.length > 0
          ? `Invalid email(s): ${invalidEmails.join(', ')}`
          : 'Please enter at least one valid institutional email.'
      );
      return;
    }
    if (roleName.trim().length < 2) {
      setFormError('Please enter a role name (e.g., Cultural Secretary, Faculty Advisor).');
      return;
    }
    if (selectedPerms.length === 0) {
      setFormError('Select at least one permission for this member.');
      return;
    }
    if (isAdvanced && saveAsCategory && newCategoryName.trim().length < 2) {
      setFormError('Enter a name for the new predefined access category.');
      return;
    }

    setInviting(true);
    setFormError('');
    try {
      const commonBody = {
        role: roleName.trim(),
        access_category: isAdvanced ? 'Custom' : selectedCategory,
        permissions: selectedPerms,
        department: department.trim() || 'General',
        save_as_category: isAdvanced && saveAsCategory,
        category_name: isAdvanced && saveAsCategory ? newCategoryName.trim() : undefined,
        category_description:
          isAdvanced && saveAsCategory ? newCategoryDesc.trim() : undefined,
      };

      if (parsedEmails.length === 1) {
        await api.organizations.invite(orgId, {
          email: parsedEmails[0],
          ...commonBody,
        });
      } else {
        await api.organizations.inviteBulk(orgId, {
          emails: parsedEmails,
          ...commonBody,
        });
      }

      if (isAdvanced && saveAsCategory) {
        const refreshed = await api.organizations.getAccessCatalog(orgId);
        setCategories(refreshed.categories);
      }
      const updatedInvs = await api.organizations.listInvitations(orgId);
      setInvitations(updatedInvs);

      setInviteOpen(false);
      const accessLabel =
        isAdvanced && saveAsCategory
          ? newCategoryName.trim()
          : isAdvanced
            ? 'Custom'
            : selectedCategory;
      setInviteNotice(
        parsedEmails.length === 1
          ? `Invitation sent to ${parsedEmails[0]} as "${roleName.trim()}" (${accessLabel} access).`
          : `${parsedEmails.length} invitations sent as "${roleName.trim()}" (${accessLabel} access).`
      );
      setEmail('');
      setRoleName('');
      setDepartment('');
      setSaveAsCategory(false);
      setNewCategoryName('');
      setNewCategoryDesc('');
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
              Roles, access categories, and permissions {activeOrg ? `for ${activeOrg.name}` : ''}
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
            onRetry={() => void loadTeamData()}
          />
        ) : members.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="No members found"
            description="Invite members or verifiers to collaborate in this organization."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--line)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-4 py-3">Role Title</th>
                    <th className="px-4 py-3">Access Level</th>
                    <th className="px-4 py-3">Department</th>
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
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                          <span>{m.access_category}</span>
                          <span className="text-[var(--ink-muted)] tabular-nums">
                            ({m.permissions.length})
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--ink-secondary)]">
                        {m.department}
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

        {/* Team Invitations Status Table */}
        {!loading && !error && (
          <section className="space-y-3 pt-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Invitations
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                In-app invitations sent to users and their current response status.
              </p>
            </div>
            {invitations.length === 0 ? (
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 py-6 text-xs text-[var(--ink-muted)]">
                No invitations have been sent yet.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--line)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--ink-secondary)]">
                      <tr>
                        <th className="px-5 py-3">Email</th>
                        <th className="px-4 py-3">Role Title</th>
                        <th className="px-4 py-3">Access Level</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {invitations.map((inv) => {
                        const badgeClass =
                          inv.status === 'accepted'
                            ? 'bg-[var(--success-soft)] text-[var(--success)]'
                            : inv.status === 'rejected'
                              ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                              : 'bg-[var(--warning-soft)] text-[var(--warning)]';
                        return (
                          <tr key={inv.id} className="hover:bg-[var(--surface-subtle)]/60">
                            <td className="px-5 py-3 text-xs font-medium text-[var(--ink)]">
                              {inv.email}
                            </td>
                            <td className="px-4 py-3 text-xs text-[var(--ink)]">
                              {inv.role}
                            </td>
                            <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
                              {inv.access_category}
                            </td>
                            <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
                              {inv.department}
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${badgeClass}`}
                              >
                                {inv.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Invite Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-modal-title"
        >
          <div className="liquid-glass-strong my-8 w-full max-w-2xl rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="invite-modal-title"
                  className="text-base font-semibold text-[var(--ink)]"
                >
                  Invite Team Member
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Name their role and choose a quick access preset or configure granular permissions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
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

            <form onSubmit={handleInvite} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="inv-email"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Institutional Email(s)
                    {parseEmails(email).length > 1 && (
                      <span className="ml-1.5 text-[11px] font-semibold text-[var(--brand)]">
                        ({parseEmails(email).length} recipients)
                      </span>
                    )}
                  </label>
                  <textarea
                    id="inv-email"
                    required
                    rows={2}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alice@institute.edu.in, bob@institute.edu.in"
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
                  />
                  <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                    Enter one or multiple emails separated by commas, spaces, or new lines.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="inv-role-name"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Custom Role Name
                  </label>
                  <input
                    id="inv-role-name"
                    type="text"
                    required
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    placeholder="e.g., Cultural Secretary"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  />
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
                    placeholder="e.g., Computer Science"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  />
                </div>
              </div>

              {/* Access Category Quick Choices + Advanced */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">
                    Access Level
                  </span>
                  <span className="text-[11px] tabular-nums text-[var(--ink-muted)]">
                    {selectedPerms.length} permissions selected
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {categories.map((cat) => {
                    const active = !isAdvanced && selectedCategory === cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => handleSelectCategory(cat)}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[var(--brand)] bg-[var(--brand-soft)]/55'
                            : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--line-strong)]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--ink)]">
                            {cat.name}
                            {!cat.is_builtin && (
                              <span className="ml-1.5 rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                                Saved
                              </span>
                            )}
                          </span>
                          {active && (
                            <Check size={14} weight="bold" className="text-[var(--brand)]" />
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                          {cat.description || `${cat.permissions.length} custom permissions`}
                        </p>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handleOpenAdvanced}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                      isAdvanced
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)]/55'
                        : 'border-dashed border-[var(--line-strong)] bg-[var(--surface-subtle)] hover:border-[var(--brand)]/50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                        <SlidersHorizontal size={14} className="text-[var(--brand)]" />
                        <span>Advanced (Fine-Grained)</span>
                      </span>
                      {isAdvanced && (
                        <Check size={14} weight="bold" className="text-[var(--brand)]" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      Individually select every read and write permission, with an option to save as a new preset.
                    </p>
                  </button>
                </div>
              </div>

              {/* Advanced Granular Permission Matrix */}
              {isAdvanced && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {groupedCatalog.map(([group, perms]) => (
                      <div key={group} className="space-y-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                          {group}
                        </div>
                        <div className="space-y-1.5">
                          {perms.map((p) => {
                            const checked = selectedPerms.includes(p.key);
                            return (
                              <label
                                key={p.key}
                                className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => togglePerm(p.key)}
                                  className="mt-0.5 h-3.5 w-3.5 accent-[var(--brand)]"
                                />
                                <span className="flex-1 leading-snug">
                                  {p.label}{' '}
                                  <span
                                    className={`ml-1 rounded px-1 py-0.2 text-[10px] font-medium ${
                                      p.mode === 'write'
                                        ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                                        : 'bg-[var(--info-soft)] text-[var(--info)]'
                                    }`}
                                  >
                                    {p.mode}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Save as New Predefined Access Category */}
                  <div className="border-t border-[var(--line)] pt-3 space-y-2.5">
                    <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveAsCategory}
                        onChange={(e) => setSaveAsCategory(e.target.checked)}
                        className="h-4 w-4 accent-[var(--brand)]"
                      />
                      <span>
                        Save this custom access set as a new predefined access category for future use
                      </span>
                    </label>

                    {saveAsCategory && (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pl-6">
                        <div>
                          <label
                            htmlFor="new-cat-name"
                            className="block text-[11px] font-medium text-[var(--ink-secondary)] mb-1"
                          >
                            Category Name
                          </label>
                          <input
                            id="new-cat-name"
                            type="text"
                            required={saveAsCategory}
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            placeholder="e.g., Faculty Observer"
                            className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="new-cat-desc"
                            className="block text-[11px] font-medium text-[var(--ink-secondary)] mb-1"
                          >
                            Short Description (optional)
                          </label>
                          <input
                            id="new-cat-desc"
                            type="text"
                            value={newCategoryDesc}
                            onChange={(e) => setNewCategoryDesc(e.target.value)}
                            placeholder="What this access level can do"
                            className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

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
