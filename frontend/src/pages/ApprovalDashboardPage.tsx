import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  CalendarBlank,
  CaretRight,
  CheckCircle,
  DownloadSimple,
  FloppyDisk,
  PaperPlaneTilt,
  Prohibit,
  ShieldCheck,
  Trash,
  User,
  WarningCircle,
} from '@phosphor-icons/react';
import { ActivityTimeline } from '../components/approval/ActivityTimeline';
import { ApprovalProcessStepper } from '../components/approval/ApprovalProcessStepper';
import { DocumentPreview } from '../components/approval/DocumentPreview';
import {
  EventSummarySection,
  type DraftFields,
} from '../components/approval/EventSummarySection';
import { RequirementsSection } from '../components/approval/RequirementsSection';
import { AppShell } from '../components/layout/AppShell';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { DossierSkeleton } from '../components/ui/LoadingSkeleton';
import {
  CompletionBannerTransition,
  TabPanelTransition,
} from '../components/ui/MotionPrimitives';
import { ApprovalStatusBadge } from '../components/ui/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import { queryClient } from '../lib/queryClient';
import type {
  ApprovalDetail,
  RequirementStatus,
  SignatureVerification,
  VerificationChallenge,
} from '../types/models';

type WorkspaceTab = 'all' | 'document' | 'requirements' | 'activity';

export function ApprovalDashboardPage() {
  const { orgId, approvalId } = useParams<{
    orgId: string;
    approvalId: string;
  }>();
  const navigate = useNavigate();
  const { user, organizations } = useAppState();

  const [approval, setApproval] = useState<ApprovalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('all');
  const [modalDecision, setModalDecision] = useState<
    'approved' | 'changes_requested' | 'rejected' | null
  >(null);
  const [pendingChallenge, setPendingChallenge] =
    useState<VerificationChallenge | null>(null);
  const [verifications, setVerifications] = useState<
    Record<string, SignatureVerification>
  >({});
  const [draft, setDraft] = useState<DraftFields>({
    title: '',
    event_type: '',
    event_date: '',
    venue: '',
    overview: '',
    purpose: '',
    faculty_coordinator: '',
  });
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);
  const [takingOwnership, setTakingOwnership] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const syncDraftFromApproval = (data: ApprovalDetail) => {
    const s = data.summary_json as {
      overview?: string;
      purpose?: string;
      faculty_coordinator?: string;
    };
    setDraft({
      title: data.title,
      event_type: data.event_type,
      event_date: data.event_date,
      venue: data.venue,
      overview: s?.overview ?? '',
      purpose: s?.purpose ?? '',
      faculty_coordinator: s?.faculty_coordinator ?? '',
    });
  };

  const loadApproval = useCallback(async () => {
    if (!approvalId) return;
    const cached = queryClient.getQueryData<ApprovalDetail>(['approval', approvalId]);
    if (cached) {
      setApproval(cached);
      syncDraftFromApproval(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await api.approvals.get(approvalId);
      setApproval(data);
      syncDraftFromApproval(data);
      queryClient.setQueryData(['approval', approvalId], data);
    } catch (err) {
      if (!cached) {
        setError(
          err instanceof Error ? err.message : 'Unable to load approval dossier.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [approvalId]);

  useEffect(() => {
    void loadApproval();
  }, [loadApproval]);

  const handleConfirmDecision = async (comment: string) => {
    if (!modalDecision || !approval) return;
    setActionError(null);
    try {
      const challenge = await api.approvals.createVerificationChallenge(
        approval.id,
        modalDecision,
        comment
      );
      setModalDecision(null);
      setPendingChallenge(challenge);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to initiate mobile verification.'
      );
      setModalDecision(null);
    }
  };

  useEffect(() => {
    if (!pendingChallenge || pendingChallenge.status !== 'pending') return;
    const timer = window.setInterval(async () => {
      try {
        const updated = await api.approvals.getVerificationChallenge(pendingChallenge.id);
        if (updated.status === 'completed') {
          window.clearInterval(timer);
          setPendingChallenge(null);
          if (updated.approval) {
            setApproval(updated.approval);
          } else {
            void loadApproval();
          }
          setFeedbackBanner(
            updated.decision === 'approved'
              ? 'Verified on mobile. Stage approved and RSA-PSS signature recorded.'
              : updated.decision === 'changes_requested'
                ? 'Verified on mobile. Changes requested and recorded in the audit thread.'
                : 'Verified on mobile. Approval request rejected.'
          );
        } else if (updated.status === 'expired' || updated.status === 'cancelled') {
          window.clearInterval(timer);
          setPendingChallenge(null);
          setActionError(
            updated.status === 'expired'
              ? 'Mobile verification timed out. Please try again.'
              : 'Mobile verification was cancelled.'
          );
        }
      } catch {
        // transient poll failure; retry next tick
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [pendingChallenge, loadApproval]);

  const handleSaveDraft = async () => {
    if (!approval) return;
    setSavingDraft(true);
    setActionError(null);
    try {
      const updated = await api.approvals.update(approval.id, {
        title: draft.title.trim() || approval.title,
        event_type: draft.event_type.trim() || approval.event_type,
        event_date: draft.event_date.trim() || 'TBD',
        venue: draft.venue.trim() || 'Not specified',
        summary_json: {
          ...approval.summary_json,
          overview: draft.overview.trim() || 'Not specified',
          purpose: draft.purpose.trim() || 'Not specified',
          faculty_coordinator: draft.faculty_coordinator.trim() || 'Not specified',
        },
      });
      setApproval(updated);
      syncDraftFromApproval(updated);
      setFeedbackBanner('Draft saved.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save draft.'
      );
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePublishDraft = async () => {
    if (!approval) return;
    setPublishing(true);
    setActionError(null);
    try {
      await api.approvals.update(approval.id, {
        title: draft.title.trim() || approval.title,
        event_type: draft.event_type.trim() || approval.event_type,
        event_date: draft.event_date.trim() || 'TBD',
        venue: draft.venue.trim() || 'Not specified',
        summary_json: {
          ...approval.summary_json,
          overview: draft.overview.trim() || 'Not specified',
          purpose: draft.purpose.trim() || 'Not specified',
          faculty_coordinator: draft.faculty_coordinator.trim() || 'Not specified',
        },
      });
      const published = await api.approvals.submit(approval.id);
      setApproval(published);
      syncDraftFromApproval(published);
      setFeedbackBanner('Approval published into the organization workflow.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to publish approval.'
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleCancelApproval = async (reason: string) => {
    if (!approval) return;
    setActionError(null);
    try {
      const updated = await api.approvals.cancel(approval.id, reason);
      setApproval(updated);
      setCancelModalOpen(false);
      setFeedbackBanner('Approval cancelled by owner. Linked reviewers have been notified.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to cancel approval.'
      );
      setCancelModalOpen(false);
    }
  };

  const handleTakeOwnership = async () => {
    if (!approval) return;
    setTakingOwnership(true);
    setActionError(null);
    try {
      const updated = await api.approvals.takeOwnership(approval.id);
      setApproval(updated);
      setFeedbackBanner('You have taken over ownership of this approval.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to take over approval ownership.'
      );
    } finally {
      setTakingOwnership(false);
    }
  };

  const handleSubmitOrResubmit = async (isResubmit: boolean) => {
    if (!approval) return;
    setResubmitting(true);
    setActionError(null);
    try {
      const updated = isResubmit
        ? await api.approvals.resubmit(approval.id)
        : await api.approvals.submit(approval.id);
      setApproval(updated);
      setFeedbackBanner(
        isResubmit
          ? 'Request resubmitted into workflow.'
          : 'Request submitted into workflow.'
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to submit request.'
      );
    } finally {
      setResubmitting(false);
    }
  };

  const handleVerifySignature = async (sigId: string) => {
    try {
      const res = await api.approvals.verifySignature(sigId);
      setVerifications((prev) => ({ ...prev, [sigId]: res }));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Signature verification failed.'
      );
    }
  };

  const handleDeleteApproval = async () => {
    if (!approval) return;
    setDeleting(true);
    setActionError(null);
    try {
      await api.approvals.delete(approval.id);
      navigate(`/org/${orgId ?? approval.organization_id}/approvals`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to delete approval.'
      );
      setDeleteConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <DossierSkeleton />
      </AppShell>
    );
  }

  if (error || !approval) {
    return (
      <AppShell>
        <ErrorState
          title="Unable to open approval dossier"
          message={error || 'Approval thread not found.'}
          onRetry={() => void loadApproval()}
        />
      </AppShell>
    );
  }

  const currentStepIndex = approval.steps.findIndex(
    (s) => s.status === 'current' || s.status === 'changes_requested'
  );
  const currentStep =
    currentStepIndex >= 0 ? approval.steps[currentStepIndex] : null;
  const nextStep =
    currentStepIndex >= 0 && currentStepIndex + 1 < approval.steps.length
      ? approval.steps[currentStepIndex + 1]
      : null;

  const isFinalized =
    approval.status === 'approved' ||
    approval.status === 'rejected' ||
    approval.status === 'cancelled';

  const activeOrg = organizations.find(
    (o) => o.id === (orgId ?? approval.organization_id)
  );
  const isApprovalOwner = Boolean(user && approval.created_by === user.id);
  const isOrgAdmin = Boolean(
    activeOrg?.current_user_permissions?.includes('org:write') ||
      activeOrg?.current_user_permissions?.includes('org:delete')
  );
  const currentReviewSteps = approval.steps.filter((s) => s.status === 'current');
  const isCurrentReviewer = Boolean(
    user &&
      currentReviewSteps.some((s) =>
        s.reviewer_user_id
          ? s.reviewer_user_id === user.id
          : s.reviewer_name === user.full_name
      )
  );
  const canOwnerEdit = isApprovalOwner && !isFinalized;
  const canDeleteApproval =
    isApprovalOwner &&
    approval.status !== 'approved' &&
    Boolean(activeOrg?.current_user_permissions?.includes('approvals:delete_own'));
  const isAnyReviewer = Boolean(
    user &&
      approval.steps.some((s) =>
        s.reviewer_user_id ? s.reviewer_user_id === user.id : s.reviewer_name === user.full_name
      )
  );
  const canExportPdf = isApprovalOwner || isOrgAdmin || isAnyReviewer;

  const tabs: { id: WorkspaceTab; label: string; count?: number }[] = [
    { id: 'all', label: 'Case File' },
    { id: 'document', label: 'Documents', count: approval.documents.length },
    { id: 'requirements', label: 'Requirements', count: approval.requirements.length },
    { id: 'activity', label: 'Activity', count: approval.activity.length },
  ];

  return (
    <AppShell>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]"
      >
        <Link
          to={`/org/${orgId ?? approval.organization_id}`}
          className="hover:text-[var(--ink)] transition-colors"
        >
          {approval.organization_name}
        </Link>
        <CaretRight size={12} />
        <Link
          to={`/org/${orgId ?? approval.organization_id}/approvals`}
          className="hover:text-[var(--ink)] transition-colors"
        >
          Approvals
        </Link>
        <CaretRight size={12} />
        <span className="font-medium tabular-nums text-[var(--ink)]">
          {approval.request_code}
        </span>
      </nav>

      <CompletionBannerTransition show={Boolean(feedbackBanner)}>
        {feedbackBanner && (
          <div
            role="status"
            className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[color-mix(in_srgb,var(--brand)_28%,transparent)] bg-[var(--brand-soft)] px-4 py-2.5 text-xs font-medium text-[var(--brand)]"
          >
            <span>{feedbackBanner}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </CompletionBannerTransition>

      {actionError && (
        <div className="mt-3">
          <InlineError message={actionError} />
        </div>
      )}

      <div className="mt-4 flex flex-col gap-6 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1 space-y-5">
          <header className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[var(--line)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--ink-secondary)]">
                    {approval.request_code}
                  </span>
                  {approval.category_name && (
                    <span className="rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--brand)]">
                      {approval.category_name}
                    </span>
                  )}
                  <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                    {approval.event_type}
                  </span>
                  <ApprovalStatusBadge status={approval.status} />
                </div>
                <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
                  {approval.status === 'draft' ? draft.title || approval.title : approval.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {approval.status === 'draft' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleSaveDraft()}
                      disabled={savingDraft || publishing}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-60 active:scale-[0.98] transition"
                    >
                      <FloppyDisk size={15} weight="bold" />
                      <span>{savingDraft ? 'Saving...' : 'Save Draft'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePublishDraft()}
                      disabled={publishing || savingDraft}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-xs font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60 active:scale-[0.98] transition"
                    >
                      <PaperPlaneTilt size={15} weight="bold" />
                      <span>{publishing ? 'Publishing...' : 'Publish'}</span>
                    </button>
                  </>
                ) : (
                  <span className="rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium tabular-nums text-[var(--ink-muted)]">
                    Version {approval.current_version}
                  </span>
                )}

                {canDeleteApproval && (
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmOpen(true)}
                    disabled={deleting}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-3 text-xs font-semibold text-[var(--danger)] hover:opacity-90 disabled:opacity-60 active:scale-[0.98] transition"
                  >
                    <Trash size={14} weight="bold" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-4 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">Organization</dt>
                <dd className="mt-0.5 font-medium text-[var(--ink)]">
                  {approval.organization_name}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">Request Owner</dt>
                <dd className="mt-0.5 flex items-center gap-1 font-medium text-[var(--ink)]">
                  <User size={13} className="text-[var(--ink-muted)]" />
                  <span>{approval.owner_name}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">Submitted</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-[var(--ink)]">
                  {approval.submitted_at
                    ? new Date(approval.submitted_at).toLocaleDateString()
                    : 'Draft'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">Event Date</dt>
                <dd className="mt-0.5 flex items-center gap-1 font-medium tabular-nums text-[var(--ink)]">
                  <CalendarBlank size={13} className="text-[var(--ink-muted)]" />
                  <span>{approval.event_date}</span>
                </dd>
              </div>
            </dl>

            <div
              role="tablist"
              aria-label="Approval workspace sections"
              className="mt-5 flex flex-wrap gap-1.5 border-t border-[var(--line)] pt-4"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                      isActive
                        ? 'text-white'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="approval-tab-pill"
                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                        className="absolute inset-0 rounded-lg bg-[var(--brand)]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                    {tab.count !== undefined && (
                      <span
                        className={`relative z-10 rounded-full px-1.5 text-[10px] tabular-nums ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-[var(--surface)] text-[var(--ink-muted)]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </header>

          <div className="xl:hidden">
            <ApprovalProcessStepper steps={approval.steps} />
          </div>

          <TabPanelTransition tabKey={activeTab} className="space-y-6">
          {activeTab === 'all' && (
            <EventSummarySection
              approval={approval}
              isDraftEditable={approval.status === 'draft' && isApprovalOwner}
              draft={draft}
              onDraftChange={(patch) =>
                setDraft((prev) => ({ ...prev, ...patch }))
              }
            />
          )}

          {(activeTab === 'all' || activeTab === 'requirements') && (
            <RequirementsSection
              requirements={approval.requirements}
              canEdit={canOwnerEdit}
              onUpdateStatus={async (reqId, status: RequirementStatus) => {
                const updated = await api.approvals.updateRequirement(
                  approval.id,
                  reqId,
                  { status }
                );
                setApproval((prev) =>
                  prev
                    ? {
                        ...prev,
                        requirements: prev.requirements.map((r) =>
                          r.id === reqId ? updated : r
                        ),
                      }
                    : prev
                );
              }}
              onAddRequirement={async (payload) => {
                const created = await api.approvals.addRequirement(
                  approval.id,
                  payload
                );
                setApproval((prev) =>
                  prev
                    ? { ...prev, requirements: [...prev.requirements, created] }
                    : prev
                );
              }}
            />
          )}

          {(activeTab === 'all' || activeTab === 'document') && (
            <section className="space-y-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Approval Documents
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Confidential documents stored privately with SHA-256 integrity hashing.
                </p>
              </div>
              <DocumentPreview
                approvalId={approval.id}
                documents={approval.documents}
                canUpload={canOwnerEdit}
                onUploaded={(doc) => {
                  setApproval((prev) =>
                    prev
                      ? {
                          ...prev,
                          current_version: doc.version,
                          documents: [doc, ...prev.documents],
                        }
                      : prev
                  );
                  void loadApproval();
                }}
              />
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'activity') && (
            <ActivityTimeline
              events={approval.activity}
              onAddComment={async (msg) => {
                const prevApproval = approval;
                const optimisticComment = {
                  id: `temp-${Date.now()}`,
                  approval_id: approval.id,
                  author_id: user?.id ?? '',
                  author_name: user?.full_name ?? 'You',
                  author_role: activeOrg?.current_user_role ?? 'Member',
                  comment_type: 'comment' as const,
                  body: msg,
                  created_at: new Date().toISOString(),
                };
                setApproval((curr) =>
                  curr
                    ? { ...curr, comments: [...curr.comments, optimisticComment] }
                    : curr
                );
                try {
                  await api.approvals.postComment(approval.id, msg);
                  void loadApproval();
                  setFeedbackBanner('Comment posted to the approval thread.');
                } catch (err) {
                  setApproval(prevApproval);
                  setActionError(
                    err instanceof Error ? err.message : 'Unable to post comment.'
                  );
                }
              }}
            />
          )}
          </TabPanelTransition>
        </div>

        <aside className="w-full shrink-0 space-y-4 xl:w-[336px] xl:sticky xl:top-6">
          <div className="hidden xl:block">
            <ApprovalProcessStepper steps={approval.steps} />
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Next Action
              </h2>
              {approval.status === 'draft' ? (
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  This request is in draft. Submit it to start the approval workflow.
                </p>
              ) : approval.status === 'changes_requested' ? (
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Changes were requested. Update documents/requirements and resubmit.
                </p>
              ) : isFinalized ? (
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  This approval thread is finalized as{' '}
                  <strong className="text-[var(--ink)]">{approval.status}</strong>.
                </p>
              ) : currentStep ? (
                <div className="mt-1.5 space-y-1 text-xs text-[var(--ink-secondary)]">
                  <div>
                    Current reviewer:{' '}
                    <span className="font-semibold text-[var(--ink)]">
                      {currentStep.reviewer_name}
                    </span>{' '}
                    ({currentStep.reviewer_role})
                  </div>
                  {nextStep && (
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      Next up: {nextStep.reviewer_name} ({nextStep.reviewer_role})
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {approval.status === 'draft' && isApprovalOwner && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => void handlePublishDraft()}
                  disabled={publishing || savingDraft}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  <PaperPlaneTilt size={16} weight="bold" />
                  <span>{publishing ? 'Publishing...' : 'Publish Approval'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveDraft()}
                  disabled={savingDraft || publishing}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-60"
                >
                  <FloppyDisk size={15} />
                  <span>{savingDraft ? 'Saving...' : 'Save Draft'}</span>
                </button>
              </div>
            )}

            {approval.status === 'approved' && (
              <div className="space-y-2.5 pt-1">
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
                  This approval is fully approved and locked. No further edits are allowed.
                </div>
                {isApprovalOwner && (
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(true)}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-4 text-sm font-semibold text-[var(--danger)] hover:opacity-90 active:scale-[0.98] transition"
                  >
                    <Prohibit size={16} weight="bold" />
                    <span>Cancel Approval</span>
                  </button>
                )}
                {!isApprovalOwner && approval.owner_deleted && isOrgAdmin && (
                  <button
                    type="button"
                    disabled={takingOwnership}
                    onClick={() => void handleTakeOwnership()}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--brand)] bg-[var(--brand-soft)] px-4 text-sm font-semibold text-[var(--brand)] hover:opacity-90 active:scale-[0.98] transition disabled:opacity-60"
                  >
                    <span>{takingOwnership ? 'Taking Over...' : 'Take Over Ownership'}</span>
                  </button>
                )}
              </div>
            )}
            {approval.status !== 'approved' && !isApprovalOwner && approval.owner_deleted && isOrgAdmin && (
              <button
                type="button"
                disabled={takingOwnership}
                onClick={() => void handleTakeOwnership()}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--brand)] bg-[var(--brand-soft)] px-4 text-sm font-semibold text-[var(--brand)] hover:opacity-90 active:scale-[0.98] transition disabled:opacity-60"
              >
                <span>{takingOwnership ? 'Taking Over...' : 'Take Over Ownership'}</span>
              </button>
            )}

            {approval.status === 'changes_requested' && isApprovalOwner && (
              <button
                type="button"
                disabled={resubmitting}
                onClick={() => void handleSubmitOrResubmit(true)}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
              >
                {resubmitting ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <PaperPlaneTilt size={16} weight="bold" />
                )}
                <span>{resubmitting ? 'Resubmitting...' : 'Resubmit Request'}</span>
              </button>
            )}

            {!isFinalized &&
              approval.status !== 'draft' &&
              approval.status !== 'changes_requested' &&
              currentStep &&
              isCurrentReviewer && (
                <div className="space-y-2 pt-1">
                  {!user?.has_signature_image && (
                    <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--ink)]">
                      <span className="font-semibold text-[var(--warning)]">Signature not uploaded:</span>{' '}
                      Your signature image is not uploaded yet.{' '}
                      <Link to="/settings" className="font-semibold text-[var(--brand)] hover:underline">
                        Upload in Personal Settings
                      </Link>{' '}
                      (3.5 cm × 1.5 cm) to include it in exported PDFs.
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setModalDecision('approved')}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] active:scale-[0.98] transition"
                  >
                    <CheckCircle size={17} weight="bold" />
                    <span>Approve Current Stage</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setModalDecision('changes_requested')}
                      className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-[var(--warning-soft)] px-3 text-xs font-semibold text-[var(--warning)] hover:opacity-90 active:scale-[0.98] transition"
                    >
                      <WarningCircle size={15} weight="bold" />
                      <span>Request Changes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalDecision('rejected')}
                      className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-3 text-xs font-semibold text-[var(--danger)] hover:opacity-90 active:scale-[0.98] transition"
                    >
                      <Prohibit size={15} weight="bold" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              )}

            {!isFinalized &&
              approval.status !== 'draft' &&
              approval.status !== 'changes_requested' &&
              currentStep &&
              !isCurrentReviewer && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs text-[var(--ink-secondary)]">
                  Currently awaiting review from{' '}
                  <span className="font-semibold text-[var(--ink)]">
                    {currentStep.reviewer_name}
                  </span>{' '}
                  ({currentStep.reviewer_role}).
                </div>
              )}
            {canExportPdf && (
              <button
                type="button"
                disabled={exportingPdf}
                onClick={async () => {
                  setExportingPdf(true);
                  setActionError(null);
                  try {
                    await api.approvals.exportPdf(approval.id, approval.request_code);
                  } catch (err) {
                    setActionError(
                      err instanceof Error ? err.message : 'Unable to export approval PDF.'
                    );
                  } finally {
                    setExportingPdf(false);
                  }
                }}
                className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface-subtle)] px-4 text-xs font-semibold text-[var(--ink)] hover:border-[var(--brand)] hover:text-[var(--brand)] disabled:opacity-60"
              >
                <DownloadSimple size={15} weight="bold" />
                <span>{exportingPdf ? 'Exporting PDF...' : 'Export Approval PDF'}</span>
              </button>
            )}
          </div>

          {approval.signatures.length > 0 && (
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-[var(--success)]" weight="bold" />
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  Digital Signatures ({approval.signatures.length})
                </h2>
              </div>
              <div className="space-y-2.5">
                {approval.signatures.map((sig) => {
                  const v = verifications[sig.id];
                  return (
                    <div
                      key={sig.id}
                      className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--ink)]">
                          {sig.signer_name}
                        </span>
                        <span className="tabular-nums text-[10px] text-[var(--ink-muted)]">
                          v{sig.document_version}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate">
                        {sig.algorithm}
                      </div>
                      {v ? (
                        <div
                          className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                            v.is_signature_valid && v.is_document_hash_matching
                              ? 'bg-[var(--success-soft)] text-[var(--success)]'
                              : 'bg-[var(--warning-soft)] text-[var(--warning)]'
                          }`}
                        >
                          {v.is_signature_valid
                            ? v.is_document_hash_matching
                              ? 'Verified: RSA-PSS valid & document hash matches'
                              : 'Signature valid, but document modified since signing'
                            : 'Invalid cryptographic signature'}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleVerifySignature(sig.id)}
                          className="text-[11px] font-semibold text-[var(--brand)] hover:underline"
                        >
                          Verify Signature
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>

      <ConfirmModal
        open={modalDecision !== null}
        title={
          modalDecision === 'approved'
            ? `Approve ${currentStep?.reviewer_role ?? 'stage'}?`
            : modalDecision === 'changes_requested'
              ? 'Request changes on this submission?'
              : 'Reject this approval request?'
        }
        description={
          modalDecision === 'approved'
            ? `This will sign and advance ${approval.title} to ${nextStep ? nextStep.reviewer_role : 'final completion'}.${
                !user?.has_signature_image
                  ? ' Note: Your signature image is not uploaded yet (upload in Personal Settings).'
                  : ''
              }`
            : modalDecision === 'changes_requested'
              ? 'The request will be marked as Changes Requested and your note will be recorded.'
              : 'Rejecting stops the approval workflow for this request. Please explain the reason.'
        }
        confirmLabel={
          modalDecision === 'approved'
            ? 'Confirm Approval'
            : modalDecision === 'changes_requested'
              ? 'Send Change Request'
              : 'Confirm Rejection'
        }
        tone={
          modalDecision === 'rejected'
            ? 'danger'
            : modalDecision === 'changes_requested'
              ? 'warning'
              : 'brand'
        }
        requireComment={modalDecision !== 'approved'}
        onCancel={() => setModalDecision(null)}
        onConfirm={handleConfirmDecision}
      />

      <ConfirmModal
        open={cancelModalOpen}
        title="Cancel Approved Request?"
        description={`This will mark ${approval.request_code} (${approval.title}) as cancelled by owner and notify everyone linked to the approval flow. Please provide a reason.`}
        confirmLabel="Confirm Cancellation"
        tone="danger"
        requireComment={true}
        onCancel={() => setCancelModalOpen(false)}
        onConfirm={handleCancelApproval}
      />

      {pendingChallenge && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-verify-title"
        >
          <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6 text-[var(--ink)] space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <ShieldCheck size={22} weight="bold" />
              </div>
              <div>
                <h3 id="mobile-verify-title" className="text-base font-semibold">
                  Verify on Magic Approvals Mobile App
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Open <strong>Magic Approvals</strong> on your phone and verify using biometrics, pattern, or device PIN to{' '}
                  <strong>
                    {pendingChallenge.decision === 'approved'
                      ? 'Approve'
                      : pendingChallenge.decision === 'changes_requested'
                        ? 'Request Changes'
                        : 'Reject'}
                  </strong>{' '}
                  ({pendingChallenge.request_code}).
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)] flex items-center justify-between">
              <span>Waiting for mobile confirmation...</span>
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand)] animate-pulse" />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  const id = pendingChallenge.id;
                  setPendingChallenge(null);
                  await api.approvals.cancelVerificationChallenge(id).catch(() => undefined);
                }}
                className="h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-approval-title"
        >
          <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6 text-[var(--ink)] space-y-4">
            <div>
              <h3 id="delete-approval-title" className="text-base font-semibold">
                Delete this approval?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                This will permanently remove <strong>{approval.title}</strong> ({approval.request_code}), including its documents, requirements, and comments. This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                disabled={deleting}
                className="h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteApproval()}
                disabled={deleting}
                className="h-9 rounded-lg bg-[var(--danger)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Approval'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
