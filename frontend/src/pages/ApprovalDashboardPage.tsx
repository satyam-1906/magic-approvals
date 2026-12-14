import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarBlank,
  CaretRight,
  CheckCircle,
  FileText,
  Prohibit,
  User,
  WarningCircle,
} from '@phosphor-icons/react';
import { ActivityTimeline } from '../components/approval/ActivityTimeline';
import { ApprovalProcessStepper } from '../components/approval/ApprovalProcessStepper';
import { DocumentPreview } from '../components/approval/DocumentPreview';
import { EventSummarySection } from '../components/approval/EventSummarySection';
import { RequirementsSection } from '../components/approval/RequirementsSection';
import { AppShell } from '../components/layout/AppShell';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { EmptyState } from '../components/ui/EmptyState';
import { ApprovalStatusBadge } from '../components/ui/StatusBadge';
import { useAppState } from '../context/AppStateContext';

type WorkspaceTab = 'all' | 'summary' | 'document' | 'requirements' | 'activity';

export function ApprovalDashboardPage() {
  const { orgId, approvalId } = useParams<{
    orgId: string;
    approvalId: string;
  }>();
  const {
    approvals,
    organizations,
    addComment,
    submitDecision,
    updateRequirementStatus,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('all');
  const [modalDecision, setModalDecision] = useState<
    'approved' | 'changes_requested' | 'rejected' | null
  >(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const approval = approvals.find((a) => a.id === approvalId);
  const org = organizations.find((o) => o.id === orgId) ?? organizations[0];

  if (!approval) {
    return (
      <AppShell>
        <EmptyState
          icon={<FileText size={22} />}
          title="Approval thread not found"
          description="This approval request may have been removed or the URL is invalid."
          action={
            <Link
              to={`/org/${org?.id ?? 'org_acm_tech'}/approvals`}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
            >
              <ArrowLeft size={15} />
              <span>Back to Approvals</span>
            </Link>
          }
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
    approval.status === 'approved' || approval.status === 'rejected';

  const handleConfirmDecision = (comment: string) => {
    if (!modalDecision) return;
    submitDecision(approval.id, modalDecision, comment);
    const msg =
      modalDecision === 'approved'
        ? 'Stage approved. Progress and activity timeline updated.'
        : modalDecision === 'changes_requested'
          ? 'Changes requested. Organizer has been notified in the demo thread.'
          : 'Request marked as rejected in demo state.';
    setFeedbackBanner(msg);
    setModalDecision(null);
  };

  const tabs: { id: WorkspaceTab; label: string; count?: number }[] = [
    { id: 'all', label: 'Case File' },
    { id: 'document', label: 'Source Document' },
    { id: 'requirements', label: 'Requirements', count: approval.requirements.length },
    { id: 'activity', label: 'Activity', count: approval.activity.length },
  ];

  return (
    <AppShell>
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]"
      >
        <Link
          to={`/org/${approval.orgId}`}
          className="hover:text-[var(--ink)] transition-colors"
        >
          {approval.organizationName}
        </Link>
        <CaretRight size={12} />
        <Link
          to={`/org/${approval.orgId}/approvals`}
          className="hover:text-[var(--ink)] transition-colors"
        >
          Approvals
        </Link>
        <CaretRight size={12} />
        <span className="font-medium tabular-nums text-[var(--ink)]">
          {approval.requestCode}
        </span>
      </nav>

      {/* Feedback Banner */}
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

      {/* Main 2-column Workspace + Contextual Right Rail */}
      <div className="mt-4 flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* CENTER: Main Approval Workspace */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Case File Header */}
          <header className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[var(--line)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--ink-secondary)]">
                    {approval.requestCode}
                  </span>
                  <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                    {approval.eventType}
                  </span>
                  <ApprovalStatusBadge status={approval.status} />
                </div>
                <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
                  {approval.title}
                </h1>
              </div>

              <span className="rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                Sample Demo Case File
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-4 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">
                  Organization
                </dt>
                <dd className="mt-0.5 font-medium text-[var(--ink)]">
                  {approval.organizationName}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">
                  Request Owner
                </dt>
                <dd className="mt-0.5 flex items-center gap-1 font-medium text-[var(--ink)]">
                  <User size={13} className="text-[var(--ink-muted)]" />
                  <span>{approval.ownerName}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">
                  Submitted
                </dt>
                <dd className="mt-0.5 font-medium tabular-nums text-[var(--ink)]">
                  {approval.submittedAt}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--ink-muted)]">
                  Event Date
                </dt>
                <dd className="mt-0.5 flex items-center gap-1 font-medium tabular-nums text-[var(--ink)]">
                  <CalendarBlank size={13} className="text-[var(--ink-muted)]" />
                  <span>{approval.eventDate}</span>
                </dd>
              </div>
            </dl>

            {/* Workspace Tabs */}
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
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--brand)] text-white'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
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

          {/* Compact Mobile/Tablet Stepper (visible below xl) */}
          <div className="xl:hidden">
            <ApprovalProcessStepper steps={approval.steps} />
          </div>

          {/* Workspace Content */}
          {(activeTab === 'all' || activeTab === 'summary') && (
            <EventSummarySection summary={approval.summary} />
          )}

          {(activeTab === 'all' || activeTab === 'requirements') && (
            <RequirementsSection
              requirements={approval.requirements}
              onUpdateStatus={(reqId, status) =>
                updateRequirementStatus(approval.id, reqId, status)
              }
            />
          )}

          {(activeTab === 'all' || activeTab === 'document') && (
            <section className="space-y-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Original Approval Document
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Source requisition submitted by {approval.ownerName}. Extracted summaries above reference these pages.
                </p>
              </div>
              <DocumentPreview document={approval.document} />
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'activity') && (
            <ActivityTimeline
              events={approval.activity}
              onAddComment={(msg) => {
                addComment(approval.id, msg);
                setFeedbackBanner('Comment posted to the approval thread.');
              }}
            />
          )}
        </div>

        {/* RIGHT: Contextual Approval Rail */}
        <aside className="w-full shrink-0 space-y-4 xl:w-[336px] xl:sticky xl:top-6">
          {/* Desktop Stepper */}
          <div className="hidden xl:block">
            <ApprovalProcessStepper steps={approval.steps} />
          </div>

          {/* Reviewer Action Panel */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Next Action
              </h2>
              {isFinalized ? (
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  This approval thread is finalized as{' '}
                  <strong className="text-[var(--ink)]">
                    {approval.status === 'approved' ? 'Approved' : 'Rejected'}
                  </strong>
                  .
                </p>
              ) : currentStep ? (
                <div className="mt-1.5 space-y-1 text-xs text-[var(--ink-secondary)]">
                  <div>
                    Current reviewer:{' '}
                    <span className="font-semibold text-[var(--ink)]">
                      {currentStep.reviewerName}
                    </span>{' '}
                    ({currentStep.reviewerRole})
                  </div>
                  {nextStep && (
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      Next up: {nextStep.reviewerName} ({nextStep.reviewerRole})
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {!isFinalized && currentStep && (
              <div className="space-y-2 pt-1">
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
          </div>

          {/* Important Dates */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Important Dates
            </h2>
            <dl className="mt-3 divide-y divide-[var(--line)] text-xs">
              {approval.importantDates.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                >
                  <dt className="text-[var(--ink-secondary)]">{item.label}</dt>
                  <dd className="font-medium tabular-nums text-[var(--ink)]">
                    {item.date}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      {/* Consequential Decision Confirmation Modal */}
      <ConfirmModal
        open={modalDecision !== null}
        title={
          modalDecision === 'approved'
            ? `Approve ${currentStep?.reviewerRole ?? 'stage'}?`
            : modalDecision === 'changes_requested'
              ? 'Request changes on this submission?'
              : 'Reject this approval request?'
        }
        description={
          modalDecision === 'approved'
            ? `This will advance ${approval.title} to ${nextStep ? nextStep.reviewerRole : 'final completion'}.`
            : modalDecision === 'changes_requested'
              ? 'The request will be marked as Changes Requested and your note will be added to the thread.'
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
    </AppShell>
  );
}
