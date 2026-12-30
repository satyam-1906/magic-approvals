import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowUpRight, Check, Plus, SignOut, Trash, UploadSimple, X } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { AppShell } from '../components/layout/AppShell';
import { BrandMark } from '../components/ui/BrandMark';
import { CustomSelect } from '../components/ui/CustomSelect';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import type {
  AccountUsage,
  ApprovalCategory,
  Organization,
  OrganizationMember,
  OrganizationSettings,
  UserSubscription,
} from '../types/models';
import { getInitials } from '../utils/format';

export function OrganizationSettingsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { refreshOrganizations } = useAppState();

  const [org, setOrg] = useState<Organization | null>(null);
  const [orgSettings, setOrgSettings] = useState<OrganizationSettings | null>(null);
  const [categories, setCategories] = useState<ApprovalCategory[]>([]);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // New Approval Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [layers, setLayers] = useState<{ layer_name: string; approver_user_id: string }[]>([
    { layer_name: '', approver_user_id: '' },
  ]);
  const [postEventRequired, setPostEventRequired] = useState(false);
  const [postEventLayers, setPostEventLayers] = useState<
    { layer_name: string; approver_user_id: string }[]
  >([{ layer_name: '', approver_user_id: '' }]);
  const [catError, setCatError] = useState('');
  const [catSaving, setCatSaving] = useState(false);

  // Delete organization modal state
  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [deletingOrg, setDeletingOrg] = useState(false);
  const [deleteOrgError, setDeleteOrgError] = useState('');

  const loadSettings = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const [orgData, settingsData, catList, memberList] = await Promise.all([
        api.organizations.get(orgId),
        api.organizations.getSettings(orgId),
        api.organizations.listApprovalCategories(orgId),
        api.organizations.listMembers(orgId),
      ]);
      setOrg(orgData);
      setOrgSettings(settingsData);
      setCategories(catList);
      setMembers(memberList.filter((m) => m.status === 'Active'));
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

  const isAdmin = Boolean(org?.current_user_permissions?.includes('org:write'));
  const canDeleteOrg = Boolean(org?.current_user_permissions?.includes('org:delete'));

  const handleDeleteOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !org) return;
    if (deleteConfirmName.trim() !== org.name) {
      setDeleteOrgError(`Type "${org.name}" exactly to confirm deletion.`);
      return;
    }
    setDeletingOrg(true);
    setDeleteOrgError('');
    try {
      await api.organizations.delete(orgId);
      await refreshOrganizations();
      navigate('/org');
    } catch (err) {
      setDeleteOrgError(
        err instanceof Error ? err.message : 'Unable to delete organization.'
      );
    } finally {
      setDeletingOrg(false);
    }
  };

  const handleAddLayer = () => {
    setLayers((prev) => [...prev, { layer_name: '', approver_user_id: '' }]);
  };

  const handleRemoveLayer = (idx: number) => {
    if (layers.length <= 1) return;
    setLayers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    if (catName.trim().length < 2) {
      setCatError('Please enter a category name (at least 2 characters).');
      return;
    }
    if (layers.length < 1) {
      setCatError('At least one approval layer is required.');
      return;
    }
    for (let i = 0; i < layers.length; i++) {
      if (layers[i].layer_name.trim().length < 2) {
        setCatError(`Please enter a name for Layer ${i + 1}.`);
        return;
      }
      if (!layers[i].approver_user_id) {
        setCatError(`Please select an approver for Layer ${i + 1}.`);
        return;
      }
    }
    const chosenIds = layers.map((l) => l.approver_user_id);
    if (new Set(chosenIds).size !== chosenIds.length) {
      setCatError('Each approval layer must have a distinct approver.');
      return;
    }
    if (postEventRequired) {
      if (postEventLayers.length === 0) {
        setCatError('Add at least one post-event report review layer.');
        return;
      }
      for (let i = 0; i < postEventLayers.length; i += 1) {
        if (!postEventLayers[i].layer_name.trim()) {
          setCatError(`Please enter a name for Post-Event Layer ${i + 1}.`);
          return;
        }
        if (!postEventLayers[i].approver_user_id) {
          setCatError(`Please select a reviewer for Post-Event Layer ${i + 1}.`);
          return;
        }
      }
    }

    setCatSaving(true);
    setCatError('');
    try {
      const created = await api.organizations.createApprovalCategory(orgId, {
        name: catName.trim(),
        layers: layers.map((l) => ({
          layer_name: l.layer_name.trim(),
          approver_user_id: l.approver_user_id,
        })),
        post_event_report_required: postEventRequired,
        post_event_layers: postEventRequired
          ? postEventLayers.map((l) => ({
              layer_name: l.layer_name.trim(),
              approver_user_id: l.approver_user_id,
            }))
          : [],
        post_event_reviewer_user_id: postEventRequired
          ? postEventLayers[0]?.approver_user_id || null
          : null,
      });
      setCategories((prev) => [...prev, created]);
      setCatModalOpen(false);
      setCatName('');
      setLayers([{ layer_name: '', approver_user_id: '' }]);
      setPostEventRequired(false);
      setPostEventLayers([{ layer_name: '', approver_user_id: '' }]);
    } catch (err) {
      setCatError(
        err instanceof Error ? err.message : 'Failed to create approval category.'
      );
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!orgId) return;
    try {
      await api.organizations.deleteApprovalCategory(orgId, categoryId);
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to delete category.'
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    setSavingSettings(true);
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
    } finally {
      setSavingSettings(false);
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
                disabled={!isAdmin}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] disabled:opacity-60 disabled:cursor-not-allowed"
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
                disabled={!isAdmin}
                onChange={(e) => setInstitution(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] disabled:opacity-60 disabled:cursor-not-allowed"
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
                disabled={!isAdmin}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>

            {orgSettings && (
              <div className="space-y-3 border-t border-[var(--line)] pt-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-[var(--ink)]">
                      RSA-PSS Digital Signatures on Approval
                    </div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      Cryptographically sign every approved stage.
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={orgSettings.require_digital_signature_on_approve}
                    aria-label="RSA-PSS Digital Signatures on Approval"
                    disabled={!isAdmin}
                    onClick={() =>
                      setOrgSettings({
                        ...orgSettings,
                        require_digital_signature_on_approve:
                          !orgSettings.require_digital_signature_on_approve,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                      orgSettings.require_digital_signature_on_approve
                        ? 'border-[var(--brand)] bg-[var(--brand)]'
                        : 'border-[var(--line-strong)] bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm ${
                        orgSettings.require_digital_signature_on_approve
                          ? 'translate-x-6'
                          : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-[var(--ink)]">
                      Encrypt Confidential Documents (AES-256-GCM)
                    </div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      Wrap document keys with RSA-OAEP before storing in S3.
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={orgSettings.encrypt_confidential_documents}
                    aria-label="Encrypt Confidential Documents (AES-256-GCM)"
                    disabled={!isAdmin}
                    onClick={() =>
                      setOrgSettings({
                        ...orgSettings,
                        encrypt_confidential_documents:
                          !orgSettings.encrypt_confidential_documents,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                      orgSettings.encrypt_confidential_documents
                        ? 'border-[var(--brand)] bg-[var(--brand)]'
                        : 'border-[var(--line-strong)] bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm ${
                        orgSettings.encrypt_confidential_documents
                          ? 'translate-x-6'
                          : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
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
              {isAdmin ? (
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex h-9 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  {savingSettings && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  <span>{savingSettings ? 'Saving...' : 'Save Changes'}</span>
                </button>
              ) : (
                <span className="text-xs text-[var(--ink-muted)]">
                  Read-only: only organization admins can edit profile or security settings.
                </span>
              )}
            </div>
          </form>

          <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Approval Categories & Multi-Layer Flows
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Members must select one of these categories when creating a new approval.
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setCatModalOpen(true);
                    setCatError('');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 text-xs font-medium text-white hover:bg-[var(--brand-strong)]"
                >
                  <Plus size={14} weight="bold" />
                  <span>New Category</span>
                </button>
              )}
            </div>

            {!isAdmin && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
                Only organization administrators can create or modify approval categories.
              </div>
            )}

            {categories.length === 0 ? (
              <p className="py-4 text-xs text-[var(--ink-muted)]">
                No approval categories configured yet.
              </p>
            ) : (
              <div className="space-y-3">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--ink)]">
                        {cat.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] tabular-nums text-[var(--ink-muted)]">
                          {cat.layers.length} {cat.layers.length === 1 ? 'layer' : 'layers'}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteCategory(cat.id)}
                            aria-label={`Delete ${cat.name}`}
                            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                          >
                            <Trash size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <ol className="space-y-1.5">
                      {cat.layers.map((layer) => (
                        <li
                          key={layer.layer_order}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-[var(--ink)]">
                            <span className="mr-2 tabular-nums text-[var(--brand)]">
                              {layer.layer_order}.
                            </span>
                            {layer.layer_name}
                          </span>
                          <span className="text-[var(--ink-secondary)]">
                            {layer.approver_name} ·{' '}
                            <span className="text-[var(--ink-muted)]">
                              {layer.approver_role}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            )}
          </section>

          {canDeleteOrg && (
            <section className="rounded-2xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)]/35 p-6 shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--danger)]">
                  Delete Organization
                </h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Permanently delete <strong>{org.name}</strong> along with all approval threads, documents, categories, and team memberships. This action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteOrgOpen(true);
                  setDeleteConfirmName('');
                  setDeleteOrgError('');
                }}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--danger)] px-4 text-xs font-semibold text-white hover:opacity-90 active:scale-[0.98] transition"
              >
                <Trash size={15} weight="bold" />
                <span>Delete Organization</span>
              </button>
            </section>
          )}
        </div>
      ) : null}

      {/* Delete Organization Confirmation Modal */}
      {deleteOrgOpen && org && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-org-modal-title"
        >
          <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2
                id="delete-org-modal-title"
                className="text-base font-semibold text-[var(--danger)]"
              >
                Delete {org.name}?
              </h2>
              <button
                type="button"
                onClick={() => setDeleteOrgOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
              This will permanently delete the organization and all its approvals, documents, and memberships. Type <strong>{org.name}</strong> below to confirm.
            </p>

            {deleteOrgError && (
              <div className="mt-3">
                <InlineError message={deleteOrgError} />
              </div>
            )}

            <form onSubmit={handleDeleteOrganization} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="confirm-org-name"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Organization Name
                </label>
                <input
                  id="confirm-org-name"
                  type="text"
                  required
                  value={deleteConfirmName}
                  onChange={(e) => {
                    setDeleteConfirmName(e.target.value);
                    if (deleteOrgError) setDeleteOrgError('');
                  }}
                  placeholder={org.name}
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteOrgOpen(false)}
                  disabled={deletingOrg}
                  className="h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deletingOrg || deleteConfirmName.trim() !== org.name}
                  className="h-9 rounded-lg bg-[var(--danger)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                >
                  {deletingOrg ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Approval Category Modal (Admin Only) */}
      {catModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-cat-modal-title"
        >
          <div className="liquid-glass-strong my-8 w-full max-w-xl rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2
                id="new-cat-modal-title"
                className="text-base font-semibold text-[var(--ink)]"
              >
                New Approval Category
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X size={18} />
              </button>
            </div>

            {catError && (
              <div className="mt-3">
                <InlineError message={catError} />
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="cat-name-input"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Name of Category
                </label>
                <input
                  id="cat-name-input"
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g., Technical Event, Financial Grant, Guest Lecture"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">
                    Approval Flow (minimum 1 layer)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddLayer}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <Plus size={12} weight="bold" />
                    <span>Add Layer</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {layers.map((layer, idx) => {
                    const usedByOtherLayers = new Set(
                      layers
                        .filter((_, i) => i !== idx)
                        .map((l) => l.approver_user_id)
                        .filter(Boolean)
                    );

                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[var(--brand)]">
                            Layer {idx + 1}
                          </span>
                          {layers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveLayer(idx)}
                              aria-label={`Remove Layer ${idx + 1}`}
                              className="text-[11px] text-[var(--danger)] hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor={`layer-name-${idx}`}
                              className="block text-[11px] font-medium text-[var(--ink-secondary)] mb-1"
                            >
                              Layer Name
                            </label>
                            <input
                              id={`layer-name-${idx}`}
                              type="text"
                              required
                              value={layer.layer_name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setLayers((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, layer_name: val } : item
                                  )
                                );
                              }}
                              placeholder="e.g., Faculty Review"
                              className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`layer-approver-${idx}`}
                              className="block text-[11px] font-medium text-[var(--ink-secondary)] mb-1"
                            >
                              Approver
                            </label>
                            <CustomSelect
                              id={`layer-approver-${idx}`}
                              ariaLabel={`Approver for Layer ${idx + 1}`}
                              value={layer.approver_user_id}
                              placeholder="Select approver..."
                              triggerClassName="h-9 rounded-lg px-2.5 text-xs"
                              onChange={(val) => {
                                setLayers((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? { ...item, approver_user_id: val }
                                      : item
                                  )
                                );
                              }}
                              options={members.map((m) => {
                                const isUsedElsewhere = usedByOtherLayers.has(m.user_id);
                                return {
                                  value: m.user_id,
                                  label: `${m.full_name} — ${m.role}${isUsedElsewhere ? ' (assigned)' : ''}`,
                                  disabled: isUsedElsewhere,
                                };
                              })}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3 space-y-2.5">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={postEventRequired}
                    onChange={(e) => {
                      setPostEventRequired(e.target.checked);
                      if (!e.target.checked) {
                        setPostEventLayers([{ layer_name: '', approver_user_id: '' }]);
                      }
                    }}
                    className="h-4 w-4 rounded border-[var(--line)] accent-[var(--brand)]"
                  />
                  <span className="text-xs font-semibold text-[var(--ink)]">
                    Post-Event Report Required
                  </span>
                </label>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Adds a multi-layer post-event report review flow that activates on the event date after all approvals are granted.
                </p>
                {postEventRequired && (
                  <div className="pt-1 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                        Post-Event Review Layers (minimum 1)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPostEventLayers((prev) => [
                            ...prev,
                            { layer_name: '', approver_user_id: '' },
                          ])
                        }
                        className="text-[11px] font-semibold text-[var(--brand)] hover:underline"
                      >
                        + Add Layer
                      </button>
                    </div>
                    {postEventLayers.map((peLayer, peIdx) => (
                      <div
                        key={peIdx}
                        className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                            Post-Event Layer {peIdx + 1}
                          </span>
                          {postEventLayers.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPostEventLayers((prev) =>
                                  prev.filter((_, i) => i !== peIdx)
                                )
                              }
                              className="text-[11px] font-medium text-[var(--danger)] hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            required
                            placeholder="Layer name (e.g., Faculty Review)"
                            value={peLayer.layer_name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPostEventLayers((prev) =>
                                prev.map((item, i) =>
                                  i === peIdx ? { ...item, layer_name: val } : item
                                )
                              );
                            }}
                            className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
                          />
                          <CustomSelect
                            ariaLabel={`Reviewer for Post-Event Layer ${peIdx + 1}`}
                            value={peLayer.approver_user_id}
                            placeholder="Select reviewer…"
                            triggerClassName="h-9 rounded-lg px-2.5 text-xs"
                            onChange={(val) => {
                              setPostEventLayers((prev) =>
                                prev.map((item, i) =>
                                  i === peIdx
                                    ? { ...item, approver_user_id: val }
                                    : item
                                )
                              );
                            }}
                            options={members.map((m) => ({
                              value: m.user_id,
                              label: `${m.full_name} — ${m.role}`,
                            }))}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="h-9 rounded-lg border border-[var(--line)] px-3.5 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={catSaving}
                  className="h-9 rounded-lg bg-[var(--brand)] px-4 text-xs font-medium text-white disabled:opacity-60"
                >
                  {catSaving ? 'Saving...' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export function PersonalSettingsPage() {
  const navigate = useNavigate();
  const { user, setUser, logout, personalSettings, updatePersonalSettings } =
    useAppState();
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpMessage, setOtpMessage] = useState('');
  const [otpError, setOtpError] = useState('');

  const [checkingDelete, setCheckingDelete] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [soloAdminOrgs, setSoloAdminOrgs] = useState<
    Array<{ id: string; name: string; short_code: string }>
  >([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const sigFileInputRef = useRef<HTMLInputElement | null>(null);
  const [sigPreviewUrl, setSigPreviewUrl] = useState<string | null>(null);
  const [sigUploading, setSigUploading] = useState(false);
  const [sigDeleting, setSigDeleting] = useState(false);
  const [sigError, setSigError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSaved, setPwSaved] = useState(false);

  const [resetFlowStep, setResetFlowStep] = useState<'idle' | 'verify_password' | 'new_passcode'>('idle');
  const [resetAccountPw, setResetAccountPw] = useState('');
  const [resetNewPasscode, setResetNewPasscode] = useState('');
  const [resetConfirmPasscode, setResetConfirmPasscode] = useState('');
  const [resetPasscodeBusy, setResetPasscodeBusy] = useState(false);
  const [resetPasscodeError, setResetPasscodeError] = useState('');
  const [resetPasscodeSuccess, setResetPasscodeSuccess] = useState('');

  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [usage, setUsage] = useState<AccountUsage | null>(null);
  const [subLoading, setSubLoading] = useState(true);
  const [subError, setSubError] = useState('');

  const loadSubscription = useCallback(async () => {
    setSubLoading(true);
    setSubError('');
    try {
      const [subRes, usageRes] = await Promise.all([
        api.subscriptions.getMe(),
        api.subscriptions.getUsage(),
      ]);
      setSubscription(subRes);
      setUsage(usageRes);
    } catch (err) {
      setSubError(
        err instanceof Error ? err.message : 'Unable to load subscription details.'
      );
    } finally {
      setSubLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubscription();
  }, [loadSubscription]);

  const loadSignaturePreview = useCallback(async () => {
    if (!user?.has_signature_image) {
      setSigPreviewUrl(null);
      return;
    }
    try {
      const url = await api.users.getSignatureBlobUrl();
      setSigPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch {
      setSigPreviewUrl(null);
    }
  }, [user?.has_signature_image]);

  useEffect(() => {
    void loadSignaturePreview();
    return () => {
      setSigPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [loadSignaturePreview]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setOtpMessage('');
    setOtpError('');
    try {
      const trimmedEmail = email.trim().toLowerCase();
      const emailChanged = Boolean(trimmedEmail && trimmedEmail !== user?.email?.toLowerCase());
      const updated = await api.users.updateMe({
        full_name: fullName.trim(),
        department: department.trim(),
        ...(emailChanged ? { email: trimmedEmail } : {}),
      });
      setUser(updated);
      setEmail(updated.email);
      setSaved(true);
      if (emailChanged) {
        setOtpMessage(`A 6-digit verification code was sent to ${updated.email}.`);
      }
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendOtp = async () => {
    setOtpSending(true);
    setOtpError('');
    setOtpMessage('');
    try {
      const res = await api.auth.sendVerificationOtp();
      setOtpMessage(res.message);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Unable to send verification code.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    const clean = otpCode.trim();
    if (!/^\d{6}$/.test(clean)) {
      setOtpError('Please enter the 6-digit verification code.');
      return;
    }
    setOtpVerifying(true);
    setOtpError('');
    setOtpMessage('');
    try {
      const updated = await api.auth.verifyEmailOtp(clean);
      setUser(updated);
      setOtpCode('');
      setOtpMessage('Email verified successfully.');
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleInitiateDeleteAccount = async () => {
    setCheckingDelete(true);
    setDeleteError('');
    setSoloAdminOrgs([]);
    try {
      const check = await api.users.checkDeleteAccount();
      if (!check.can_delete) {
        setSoloAdminOrgs(check.solo_admin_organizations);
        return;
      }
      if (!check.has_password) {
        setDeleteError(
          'Please set a password for your account first before confirming account deletion.'
        );
        return;
      }
      setDeletePassword('');
      setShowDeleteModal(true);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Unable to verify account deletion eligibility.'
      );
    } finally {
      setCheckingDelete(false);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletePassword.trim()) {
      setDeleteError('Please enter your password to confirm.');
      return;
    }
    setDeletingAccount(true);
    setDeleteError('');
    try {
      await api.users.deleteAccount(deletePassword);
      setShowDeleteModal(false);
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Unable to delete account.'
      );
    } finally {
      setDeletingAccount(false);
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
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <span>{user?.email}</span>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    user?.is_email_verified
                      ? 'bg-[var(--success-soft)] text-[var(--success)]'
                      : 'bg-[var(--warning-soft)] text-[var(--warning)]'
                  }`}
                >
                  {user?.is_email_verified ? 'Verified' : 'Verification Required'}
                </span>
              </div>
            </div>
          </div>

          {error && <InlineError message={error} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="prof-email"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              />
              <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                Changing your email address requires automatic OTP re-verification.
              </p>
            </div>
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

          {user && !user.is_email_verified && (
            <div className="mt-4 rounded-xl border border-[var(--warning)]/35 bg-[var(--warning-soft)]/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[var(--ink)]">
                    Verify Your Email Address
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    Enter the 6-digit OTP sent to <strong>{user.email}</strong>.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={otpSending}
                  onClick={() => void handleSendOtp()}
                  className="h-8 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--brand)] disabled:opacity-60"
                >
                  {otpSending ? 'Sending...' : 'Send / Resend OTP'}
                </button>
              </div>
              {otpError && <InlineError message={otpError} />}
              {otpMessage && (
                <div className="text-xs font-medium text-[var(--success)]">{otpMessage}</div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  aria-label="6-digit email verification OTP"
                  className="h-9 w-44 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm tracking-widest tabular-nums text-[var(--ink)]"
                />
                <button
                  type="button"
                  disabled={otpVerifying || otpCode.length !== 6}
                  onClick={() => void handleVerifyOtp()}
                  className="h-9 rounded-lg bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  {otpVerifying ? 'Verifying...' : 'Verify Email'}
                </button>
              </div>
            </div>
          )}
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
              {(['light', 'dark'] as const).map((mode) => {
                const active = personalSettings.theme === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updatePersonalSettings({ theme: mode })}
                    className={`relative rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      active ? 'text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="theme-toggle-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[var(--brand)]"
                      />
                    )}
                    <span className="relative z-10">{mode}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Subscription &amp; Upgrade
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                View your current plan tier and upgrade your account limits at any time.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link
                to="/settings/billing"
                className="h-9 inline-flex items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
              >
                Manage Billing
              </Link>
              <Link
                to="/pricing"
                className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white transition hover:bg-[var(--brand-strong)]"
              >
                {subscription?.tier_id === 'institution' ? 'View Plans' : 'Upgrade Plan'}
                <ArrowUpRight size={14} weight="bold" />
              </Link>
            </div>
          </div>

          {subLoading ? (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 text-xs text-[var(--ink-muted)]">
              Loading current subscription...
            </div>
          ) : subError ? (
            <InlineError message={subError} />
          ) : subscription ? (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-semibold text-[var(--ink)]">
                    {subscription.display_name} Plan
                  </span>
                  <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[var(--brand)]">
                    {subscription.tier_id}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                      subscription.status === 'active'
                        ? 'bg-[var(--success-soft)] text-[var(--success)]'
                        : subscription.status === 'halted' || subscription.status === 'past_due'
                          ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                          : 'bg-[var(--surface)] text-[var(--ink-secondary)] border border-[var(--line)]'
                    }`}
                  >
                    {subscription.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="text-sm font-semibold text-[var(--ink)] tabular-nums">
                  ₹{subscription.price_inr.toLocaleString('en-IN')}
                  <span className="text-xs font-normal text-[var(--ink-muted)]"> / month</span>
                </div>
              </div>

              {usage && (
                <div className="grid gap-2 border-t border-[var(--line)] pt-3 text-xs text-[var(--ink-secondary)] sm:grid-cols-2">
                  <div>
                    Organizations owned:{' '}
                    <span className="font-semibold text-[var(--ink)] tabular-nums">
                      {usage.organizations_owned} / {usage.organizations_limit}
                    </span>
                  </div>
                  <div className="sm:text-right">
                    <Link
                      to="/pricing"
                      className="font-medium text-[var(--brand)] hover:underline"
                    >
                      Compare all tiers &amp; pricing →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Signature Image
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)] max-w-xl">
                Upload your handwritten signature image (recommended dimensions: <strong>3.5 cm × 1.5 cm</strong>, PNG or JPEG). It will be placed on exported approval PDFs whenever you review and approve a request.
              </p>
            </div>
            <input
              ref={sigFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setSigUploading(true);
                setSigError('');
                try {
                  const updated = await api.users.uploadSignature(file);
                  setUser(updated);
                } catch (err) {
                  setSigError(
                    err instanceof Error ? err.message : 'Unable to upload signature image.'
                  );
                } finally {
                  setSigUploading(false);
                }
              }}
            />
            {!user?.has_signature_image && (
              <button
                type="button"
                disabled={sigUploading}
                onClick={() => sigFileInputRef.current?.click()}
                className="h-9 shrink-0 inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-xs font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
              >
                <UploadSimple size={14} weight="bold" />
                {sigUploading ? 'Uploading...' : 'Upload Signature'}
              </button>
            )}
          </div>

          {sigError && <InlineError message={sigError} />}

          {user?.has_signature_image && (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4">
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Saved Signature Preview (3.5 cm × 1.5 cm)
                </div>
                <div className="flex h-[75px] w-[175px] items-center justify-center overflow-hidden rounded-lg border border-[var(--line-strong)] bg-white p-1.5">
                  {sigPreviewUrl ? (
                    <img
                      src={sigPreviewUrl}
                      alt="Your saved signature"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-[11px] text-[var(--ink-muted)]">Loading preview...</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={sigUploading || sigDeleting}
                  onClick={() => sigFileInputRef.current?.click()}
                  className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-60"
                >
                  <UploadSimple size={14} />
                  {sigUploading ? 'Replacing...' : 'Replace'}
                </button>
                <button
                  type="button"
                  disabled={sigUploading || sigDeleting}
                  onClick={async () => {
                    setSigDeleting(true);
                    setSigError('');
                    try {
                      const updated = await api.users.deleteSignature();
                      setUser(updated);
                      setSigPreviewUrl(null);
                    } catch (err) {
                      setSigError(
                        err instanceof Error ? err.message : 'Unable to delete signature image.'
                      );
                    } finally {
                      setSigDeleting(false);
                    }
                  }}
                  className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger)] hover:text-white disabled:opacity-60"
                >
                  <Trash size={14} />
                  {sigDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              {user?.has_password === false ? 'Set Password' : 'Change Password'}
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {user?.has_password === false
                ? 'Set a password so you can sign in directly with your email and password.'
                : 'Update your account password. Use at least 8 characters.'}
            </p>
          </div>

          {pwError && <InlineError message={pwError} />}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPwError('');
              setPwSaved(false);
              if (user?.has_password !== false && !currentPassword) {
                setPwError('Please enter your current password.');
                return;
              }
              if (newPassword.length < 8) {
                setPwError('New password must be at least 8 characters.');
                return;
              }
              if (newPassword !== confirmNewPassword) {
                setPwError('New passwords do not match.');
                return;
              }
              setPwSaving(true);
              try {
                const updated =
                  user?.has_password === false
                    ? await api.users.setPassword(newPassword)
                    : await api.users.changePassword(currentPassword, newPassword);
                setUser(updated);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmNewPassword('');
                setPwSaved(true);
                setTimeout(() => setPwSaved(false), 3000);
              } catch (err) {
                setPwError(
                  err instanceof Error ? err.message : 'Unable to update password.'
                );
              } finally {
                setPwSaving(false);
              }
            }}
            className="space-y-3"
          >
            {user?.has_password !== false && (
              <div>
                <label
                  htmlFor="settings-current-pw"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Current Password
                </label>
                <input
                  id="settings-current-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-new-pw"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  New Password
                </label>
                <input
                  id="settings-new-pw"
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-confirm-pw"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Confirm New Password
                </label>
                <input
                  id="settings-confirm-pw"
                  type="password"
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-1">
              {pwSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--success)]">
                  <Check size={14} weight="bold" />
                  Password updated
                </span>
              )}
              <button
                type="submit"
                disabled={pwSaving}
                className="h-9 rounded-xl bg-[var(--brand)] px-4 text-xs font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
              >
                {pwSaving
                  ? 'Updating...'
                  : user?.has_password === false
                    ? 'Set Password'
                    : 'Update Password'}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Reviewer Passcode
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Your 6-digit reviewer passcode authorizes approve, reject, and change-request decisions before RSA-PSS signing.
              </p>
            </div>
            {resetFlowStep === 'idle' && (
              <button
                type="button"
                onClick={() => {
                  setResetFlowStep('verify_password');
                  setResetAccountPw('');
                  setResetNewPasscode('');
                  setResetConfirmPasscode('');
                  setResetPasscodeError('');
                  setResetPasscodeSuccess('');
                }}
                className="h-9 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] hover:border-[var(--brand)] hover:text-[var(--brand)] transition"
              >
                Reset Reviewer Passcode
              </button>
            )}
          </div>

          {resetPasscodeSuccess && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
              <Check size={14} weight="bold" />
              <span>{resetPasscodeSuccess}</span>
            </div>
          )}

          {resetFlowStep === 'verify_password' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setResetPasscodeError('');
                if (!resetAccountPw) {
                  setResetPasscodeError('Please enter your account password.');
                  return;
                }
                setResetPasscodeBusy(true);
                try {
                  await api.users.verifyPasswordForPasscodeReset(resetAccountPw);
                  setResetFlowStep('new_passcode');
                } catch (err) {
                  setResetPasscodeError(
                    err instanceof Error ? err.message : 'Incorrect account password.'
                  );
                } finally {
                  setResetPasscodeBusy(false);
                }
              }}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 space-y-3"
            >
              <div className="text-xs font-semibold text-[var(--ink)]">
                Step 1 of 2 — Verify Your Account Password
              </div>
              {resetPasscodeError && <InlineError message={resetPasscodeError} />}
              <div>
                <label
                  htmlFor="reset-passcode-pw"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Account Password
                </label>
                <input
                  id="reset-passcode-pw"
                  type="password"
                  required
                  value={resetAccountPw}
                  onChange={(e) => setResetAccountPw(e.target.value)}
                  placeholder="Enter your account password"
                  className="h-10 w-full max-w-sm rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={resetPasscodeBusy}
                  className="h-9 rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  {resetPasscodeBusy ? 'Verifying...' : 'Verify Password'}
                </button>
                <button
                  type="button"
                  onClick={() => setResetFlowStep('idle')}
                  className="h-9 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {resetFlowStep === 'new_passcode' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setResetPasscodeError('');
                if (!/^\d{6}$/.test(resetNewPasscode)) {
                  setResetPasscodeError('New passcode must be exactly 6 digits.');
                  return;
                }
                if (resetNewPasscode !== resetConfirmPasscode) {
                  setResetPasscodeError('Passcodes do not match.');
                  return;
                }
                setResetPasscodeBusy(true);
                try {
                  const updated = await api.users.resetReviewerPasscode(
                    resetAccountPw,
                    resetNewPasscode
                  );
                  setUser(updated);
                  setResetFlowStep('idle');
                  setResetAccountPw('');
                  setResetNewPasscode('');
                  setResetConfirmPasscode('');
                  setResetPasscodeSuccess('Reviewer passcode updated successfully.');
                } catch (err) {
                  setResetPasscodeError(
                    err instanceof Error ? err.message : 'Unable to reset reviewer passcode.'
                  );
                } finally {
                  setResetPasscodeBusy(false);
                }
              }}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 space-y-3"
            >
              <div className="text-xs font-semibold text-[var(--ink)]">
                Step 2 of 2 — Enter New 6-Digit Reviewer Passcode
              </div>
              {resetPasscodeError && <InlineError message={resetPasscodeError} />}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-lg">
                <div>
                  <label
                    htmlFor="reset-new-passcode"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    New 6-Digit Passcode
                  </label>
                  <input
                    id="reset-new-passcode"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={resetNewPasscode}
                    onChange={(e) =>
                      setResetNewPasscode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="••••••"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm tracking-widest tabular-nums text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reset-confirm-passcode"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Confirm 6-Digit Passcode
                  </label>
                  <input
                    id="reset-confirm-passcode"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={resetConfirmPasscode}
                    onChange={(e) =>
                      setResetConfirmPasscode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="••••••"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm tracking-widest tabular-nums text-[var(--ink)]"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={resetPasscodeBusy || resetNewPasscode.length !== 6}
                  className="h-9 rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  {resetPasscodeBusy ? 'Saving...' : 'Save New Passcode'}
                </button>
                <button
                  type="button"
                  onClick={() => setResetFlowStep('idle')}
                  className="h-9 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Legal &amp; Policies
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Review the terms and privacy practices governing your Magic Approvals account.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
              <Link
                to="/terms-of-service"
                className="text-[var(--brand)] hover:underline"
              >
                Terms of Service
              </Link>
              <Link
                to="/subscription-policy"
                className="text-[var(--brand)] hover:underline"
              >
                Subscription Policy
              </Link>
              <Link
                to="/refund-policy"
                className="text-[var(--brand)] hover:underline"
              >
                Refund &amp; Cancellation Policy
              </Link>
              <Link
                to="/privacy-policy"
                className="text-[var(--brand)] hover:underline"
              >
                Privacy Policy
              </Link>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Session
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Sign out of your Magic Approvals session on this browser.
              </p>
            </div>
            <button
              type="button"
              disabled={signingOut}
              onClick={async () => {
                setSigningOut(true);
                try {
                  await logout();
                  navigate('/login', { replace: true });
                } finally {
                  setSigningOut(false);
                }
              }}
              className="h-9 shrink-0 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] hover:border-[var(--danger)] hover:text-[var(--danger)] transition disabled:opacity-60"
            >
              <SignOut size={14} weight="bold" />
              {signingOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--danger)]/30 bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--danger)]">
                Delete Account
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)] max-w-xl">
                Immediately anonymise your account, remove your profile picture, and revoke all sessions while preserving verifiable institutional signatures. A restricted legal retention copy is destroyed after 180 days.
              </p>
            </div>
            <button
              type="button"
              onClick={handleInitiateDeleteAccount}
              disabled={checkingDelete}
              className="h-9 shrink-0 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger)] hover:text-white transition disabled:opacity-60"
            >
              <Trash size={14} weight="bold" />
              {checkingDelete ? 'Checking...' : 'Delete Account'}
            </button>
          </div>

          {deleteError && <InlineError message={deleteError} />}

          {soloAdminOrgs.length > 0 && (
            <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-4 space-y-2">
              <div className="text-xs font-semibold text-[var(--ink)]">
                Action required: Appoint another admin first
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                You are currently the only admin in the following organization(s). Please promote another member to Admin before deleting your account:
              </p>
              <ul className="space-y-1.5 pt-1">
                {soloAdminOrgs.map((org) => (
                  <li key={org.id} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink)]">
                      {org.name} ({org.short_code})
                    </span>
                    <Link
                      to={`/org/${org.id}/team`}
                      className="font-semibold text-[var(--brand)] hover:underline"
                    >
                      Manage Team
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleConfirmDeleteAccount}
            className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--danger)]">
                Confirm Account Deletion
              </h3>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="rounded-lg p-1 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Enter your password to confirm. Your account will be anonymised immediately, organization ownership will be transferred, your profile picture and queued emails will be removed, and a restricted legal copy will be purged in 180 days.
            </p>
            {deleteError && <InlineError message={deleteError} />}
            <div>
              <label
                htmlFor="delete-account-password"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Password
              </label>
              <input
                id="delete-account-password"
                type="password"
                autoFocus
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your account password"
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={deletingAccount}
                className="h-9 rounded-xl border border-[var(--line)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletingAccount}
                className="h-9 rounded-xl bg-[var(--danger)] px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {deletingAccount ? 'Deleting...' : 'Confirm Delete Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
