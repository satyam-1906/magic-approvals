import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../../src/api/approvals';
import { ApiError } from '../../../../src/api/client';
import { organizationsApi } from '../../../../src/api/organizations';
import { ApprovalStepper } from '../../../../src/components/ApprovalStepper';
import { ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { StatusBadge } from '../../../../src/components/StatusBadge';
import { useAuthStore } from '../../../../src/store/authStore';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';
import type { OrganizationMember, WorkflowStep } from '../../../../src/types/models';

type DecisionAction = 'approve' | 'request-changes' | 'reject';

export default function ApprovalDetailScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { approvalId } = useLocalSearchParams<{ approvalId: string }>();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const [decisionModal, setDecisionModal] = useState<DecisionAction | null>(null);
  const [decisionComment, setDecisionComment] = useState('');
  const [decisionPasscode, setDecisionPasscode] = useState('');
  const [reassignStep, setReassignStep] = useState<WorkflowStep | null>(null);
  const [selectedMember, setSelectedMember] = useState<OrganizationMember | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editEventType, setEditEventType] = useState('');
  const [editEventDate, setEditEventDate] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [postEventModal, setPostEventModal] = useState<DecisionAction | null>(null);
  const [postEventComment, setPostEventComment] = useState('');
  const [postEventPasscode, setPostEventPasscode] = useState('');

  const detailQuery = useQuery({
    queryKey: ['approval', approvalId],
    queryFn: () => approvalsApi.get(approvalId!),
    enabled: Boolean(approvalId),
  });

  const approval = detailQuery.data;

  const membersQuery = useQuery({
    queryKey: ['org-members', approval?.organization_id],
    queryFn: () => organizationsApi.listMembers(approval!.organization_id),
    enabled: Boolean(approval?.organization_id),
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['approval', approvalId] });
    if (approval?.organization_id) {
      queryClient.invalidateQueries({ queryKey: ['approvals', approval.organization_id] });
      queryClient.invalidateQueries({ queryKey: ['org-metrics', approval.organization_id] });
    }
  };

  const decisionMutation = useMutation({
    mutationFn: async ({
      action,
      passcode,
      comment,
    }: {
      action: DecisionAction;
      passcode: string;
      comment?: string;
    }) => {
      if (action === 'approve') return approvalsApi.approve(approvalId!, passcode, comment);
      if (action === 'request-changes')
        return approvalsApi.requestChanges(approvalId!, passcode, comment);
      return approvalsApi.reject(approvalId!, passcode, comment);
    },
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDecisionModal(null);
      setDecisionComment('');
      setDecisionPasscode('');
      refreshAll();
    },
    onError: async (err) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Verification or action failed',
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to complete action.'
      );
    },
  });

  const postEventUploadMutation = useMutation({
    mutationFn: async () => {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) {
        return null;
      }
      const asset = picked.assets[0];
      return approvalsApi.uploadPostEventReport(approvalId!, {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType || 'application/pdf',
      });
    },
    onSuccess: async (res) => {
      if (!res) return;
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refreshAll();
      Alert.alert('Uploaded', 'Post-event report uploaded. Submit it for review when ready.');
    },
    onError: async (err) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Upload failed',
        err instanceof ApiError ? err.message : 'Unable to upload post-event report.'
      );
    },
  });

  const postEventBillsUploadMutation = useMutation({
    mutationFn: async () => {
      const picked = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.length) {
        return null;
      }
      return approvalsApi.uploadPostEventFinanceBills(
        approvalId!,
        picked.assets.map((asset) => ({
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType || 'application/octet-stream',
        }))
      );
    },
    onSuccess: async (res) => {
      if (!res) return;
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refreshAll();
      Alert.alert('Uploaded', `${res.length} bill(s)/receipt(s) uploaded for finance verification.`);
    },
    onError: async (err) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Upload failed',
        err instanceof ApiError ? err.message : 'Unable to upload bills or receipts.'
      );
    },
  });

  const postEventBillDeleteMutation = useMutation({
    mutationFn: (docId: string) => approvalsApi.deletePostEventFinanceBill(approvalId!, docId),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refreshAll();
    },
    onError: async (err) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Remove failed',
        err instanceof ApiError ? err.message : 'Unable to remove bill or receipt.'
      );
    },
  });

  const postEventSubmitMutation = useMutation({
    mutationFn: () => approvalsApi.submitPostEventReport(approvalId!),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refreshAll();
      Alert.alert('Submitted', 'Post-event report submitted for review.');
    },
    onError: async (err) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Submit failed',
        err instanceof ApiError ? err.message : 'Unable to submit post-event report.'
      );
    },
  });

  const postEventDecisionMutation = useMutation({
    mutationFn: async ({
      action,
      passcode,
      comment,
    }: {
      action: DecisionAction;
      passcode: string;
      comment?: string;
    }) => {
      if (action === 'approve')
        return approvalsApi.approvePostEventReport(approvalId!, passcode, comment);
      if (action === 'request-changes')
        return approvalsApi.requestChangesPostEventReport(approvalId!, passcode, comment);
      return approvalsApi.rejectPostEventReport(approvalId!, passcode, comment);
    },
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPostEventModal(null);
      setPostEventComment('');
      setPostEventPasscode('');
      refreshAll();
    },
    onError: async (err) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Verification or action failed',
        err instanceof ApiError ? err.message : 'Unable to record post-event report decision.'
      );
    },
  });

  const lifecycleMutation = useMutation({
    mutationFn: async (action: 'submit' | 'resubmit' | 'cancel' | 'delete') => {
      if (action === 'submit') return approvalsApi.submit(approvalId!);
      if (action === 'resubmit') return approvalsApi.resubmit(approvalId!);
      if (action === 'cancel') return approvalsApi.cancel(approvalId!, cancelReason.trim() || undefined);
      return approvalsApi.delete(approvalId!);
    },
    onSuccess: async (_data, action) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (action === 'cancel') {
        setCancelOpen(false);
        setCancelReason('');
      }
      if (action === 'delete') {
        if (approval?.organization_id) {
          queryClient.invalidateQueries({ queryKey: ['approvals', approval.organization_id] });
        }
        router.back();
      } else {
        refreshAll();
      }
    },
    onError: (err) => {
      Alert.alert('Request failed', err instanceof ApiError ? err.message : 'Unable to update approval.');
    },
  });

  const reassignMutation = useMutation({
    mutationFn: (member: OrganizationMember) =>
      approvalsApi.reassign(approvalId!, {
        step_id: reassignStep!.id,
        reviewer_user_id: member.user_id,
        reviewer_name: member.full_name,
        reviewer_role: member.role,
        department: member.department,
      }),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setReassignStep(null);
      setSelectedMember(null);
      refreshAll();
    },
    onError: (err) => {
      Alert.alert('Reassignment failed', err instanceof ApiError ? err.message : 'Unable to reassign reviewer.');
    },
  });

  const editMutation = useMutation({
    mutationFn: () =>
      approvalsApi.update(approvalId!, {
        title: editTitle.trim(),
        event_type: editEventType.trim(),
        event_date: editEventDate.trim(),
        venue: editVenue.trim(),
      }),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditOpen(false);
      refreshAll();
    },
    onError: (err) => {
      Alert.alert('Update failed', err instanceof ApiError ? err.message : 'Unable to save changes.');
    },
  });

  const takeOwnershipMutation = useMutation({
    mutationFn: () => approvalsApi.takeOwnership(approvalId!),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Ownership Transferred', 'You are now the owner of this approval.');
      refreshAll();
    },
    onError: (err) => {
      Alert.alert(
        'Action failed',
        err instanceof ApiError ? err.message : 'Unable to take over approval ownership.'
      );
    },
  });

  if (detailQuery.isLoading) {
    return <LoadingState label="Loading approval case file..." />;
  }

  if (detailQuery.isError || !approval) {
    return (
      <ErrorState
        message={
          detailQuery.error instanceof ApiError
            ? detailQuery.error.message
            : 'Unable to load this approval.'
        }
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const isOwner = user?.id === approval.created_by;
  const myMembership = membersQuery.data?.find((m) => m.user_id === user?.id);
  const isOrgAdmin = Boolean(
    myMembership &&
      (myMembership.access_category === 'Admin' ||
        myMembership.permissions?.includes('org:write') ||
        myMembership.permissions?.includes('org:delete'))
  );
  const currentSteps = approval.steps.filter((s) => s.status === 'current');
  const isAssignedReviewer = Boolean(
    user &&
      currentSteps.some((s) =>
        s.reviewer_user_id
          ? s.reviewer_user_id === user.id
          : s.reviewer_name === user.full_name
      )
  );
  const isAnyReviewer = Boolean(
    user &&
      (approval.post_event_reviewer_user_id === user.id ||
        approval.post_event_steps?.some((s) => s.reviewer_user_id === user.id) ||
        approval.steps.some((s) =>
          s.reviewer_user_id
            ? s.reviewer_user_id === user.id
            : s.reviewer_name === user.full_name
        ))
  );
  const canExportPdf = isOwner || isOrgAdmin || isAnyReviewer;
  const activePostEventStep = approval.post_event_steps?.find(
    (s) => s.status === 'current'
  );
  const isPostEventReviewer = Boolean(
    user &&
      (activePostEventStep
        ? activePostEventStep.reviewer_user_id === user.id
        : approval.post_event_reviewer_user_id === user.id)
  );
  const postEventDocs = approval.documents.filter(
    (d) => d.doc_type === 'post_event_report'
  );
  const financeBillDocs = approval.documents.filter(
    (d) => d.doc_type === 'finance_bill'
  );
  const canTakeReviewAction =
    (approval.status === 'submitted' || approval.status === 'under_review') &&
    isAssignedReviewer;

  const summaryEntries = Object.entries(approval.summary_json || {}).filter(
    ([, v]) => v !== null && v !== undefined && String(v).trim() !== ''
  );

  const confirmLifecycle = (action: 'submit' | 'resubmit' | 'cancel' | 'delete', title: string, msg: string) => {
    Alert.alert(title, msg, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Confirm',
        style: action === 'delete' || action === 'cancel' ? 'destructive' : 'default',
        onPress: () => lifecycleMutation.mutate(action),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: approval.request_code || 'Approval Case File' }} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={detailQuery.isRefetching} onRefresh={() => detailQuery.refetch()} />
        }
      >
        {/* Header Overview */}
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.code}>{approval.request_code}</Text>
            <StatusBadge status={approval.status} />
          </View>
          <Text style={styles.title}>{approval.title}</Text>
          <Text style={styles.subTitle}>
            {approval.organization_name}
            {approval.category_name ? ` · ${approval.category_name}` : ''}
          </Text>

          <View style={styles.metaGrid}>
            <MetaItem label="Owner" value={approval.owner_name} />
            <MetaItem label="Event Type" value={approval.event_type || 'Not specified'} />
            <MetaItem label="Event Date" value={approval.event_date || 'Not specified'} />
            <MetaItem label="Venue" value={approval.venue || 'Not specified'} />
            <MetaItem label="Version" value={`v${approval.current_version}`} />
            <MetaItem
              label="Submitted"
              value={
                approval.submitted_at
                  ? new Date(approval.submitted_at).toLocaleDateString()
                  : 'Draft'
              }
            />
          </View>
        </View>

        {/* Action Panel */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Actions</Text>
          {lifecycleMutation.isPending ? (
            <ActivityIndicator color={colors.brand} style={{ marginVertical: spacing[3] }} />
          ) : (
            <View style={styles.actionWrap}>
              {isOwner &&
                (approval.status === 'draft' || approval.status === 'changes_requested') && (
                  <Pressable
                    style={[styles.actionBtn, styles.btnGhost]}
                    onPress={() => {
                      setEditTitle(approval.title);
                      setEditEventType(approval.event_type || '');
                      setEditEventDate(approval.event_date || '');
                      setEditVenue(approval.venue || '');
                      setEditOpen(true);
                    }}
                  >
                    <Text style={styles.btnGhostText}>Edit Details</Text>
                  </Pressable>
                )}

              {approval.status === 'draft' && isOwner && (
                <Pressable
                  style={[styles.actionBtn, styles.btnPrimary]}
                  onPress={() =>
                    confirmLifecycle(
                      'submit',
                      'Submit Approval',
                      'Submit this draft into the organization approval workflow?'
                    )
                  }
                >
                  <Text style={styles.btnPrimaryText}>Submit for Review</Text>
                </Pressable>
              )}

              {approval.status === 'changes_requested' && isOwner && (
                <Pressable
                  style={[styles.actionBtn, styles.btnPrimary]}
                  onPress={() =>
                    confirmLifecycle(
                      'resubmit',
                      'Resubmit Approval',
                      'Resubmit this approval for review after addressing requested changes?'
                    )
                  }
                >
                  <Text style={styles.btnPrimaryText}>Resubmit</Text>
                </Pressable>
              )}

              {!canTakeReviewAction &&
                (approval.status === 'submitted' || approval.status === 'under_review') &&
                currentSteps.length > 0 && (
                  <View style={styles.reviewStageNote}>
                    <Text style={styles.reviewStageNoteText}>
                      Current review stage:{' '}
                      {currentSteps
                        .map((s) => `${s.reviewer_name} (${s.reviewer_role})`)
                        .join(', ')}
                    </Text>
                  </View>
                )}

              {canTakeReviewAction && (
                <>
                  {!user?.has_signature_image && (
                    <View
                      style={{
                        width: '100%',
                        borderRadius: radius.md,
                        borderWidth: 1,
                        borderColor: colors.warning,
                        backgroundColor: colors.warningBg,
                        padding: spacing.sm,
                      }}
                    >
                      <Text style={{ fontSize: 12, color: colors.ink }}>
                        Signature not uploaded: Upload a 3.5 cm × 1.5 cm signature in Personal Settings to include it in exported PDFs.
                      </Text>
                    </View>
                  )}
                  <Pressable
                    style={[styles.actionBtn, styles.btnSuccess]}
                    onPress={() => {
                      setDecisionComment('');
                      setDecisionModal('approve');
                    }}
                  >
                    <Text style={styles.btnPrimaryText}>Approve</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionBtn, styles.btnWarning]}
                    onPress={() => {
                      setDecisionComment('');
                      setDecisionModal('request-changes');
                    }}
                  >
                    <Text style={styles.btnWarningText}>Request Changes</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionBtn, styles.btnDanger]}
                    onPress={() => {
                      setDecisionComment('');
                      setDecisionModal('reject');
                    }}
                  >
                    <Text style={styles.btnPrimaryText}>Reject</Text>
                  </Pressable>
                </>
              )}

              {approval.status === 'approved' && (
                <>
                  <View style={styles.reviewStageNote}>
                    <Text style={styles.reviewStageNoteText}>
                      This approval is fully approved and locked. No further edits are allowed.
                    </Text>
                  </View>
                  {isOwner && (
                    <Pressable
                      style={[styles.actionBtn, styles.btnDangerOutline]}
                      onPress={() => {
                        setCancelReason('');
                        setCancelOpen(true);
                      }}
                    >
                      <Text style={styles.btnDangerOutlineText}>Cancel Approval</Text>
                    </Pressable>
                  )}
                </>
              )}

              {isOwner &&
                ['draft', 'submitted', 'under_review', 'changes_requested'].includes(
                  approval.status
                ) && (
                  <Pressable
                    style={[styles.actionBtn, styles.btnGhost]}
                    onPress={() => {
                      setCancelReason('');
                      setCancelOpen(true);
                    }}
                  >
                    <Text style={styles.btnGhostText}>Cancel Request</Text>
                  </Pressable>
                )}

              {isOwner && approval.status !== 'approved' && (
                <Pressable
                  style={[styles.actionBtn, styles.btnDangerOutline]}
                  onPress={() =>
                    confirmLifecycle(
                      'delete',
                      'Delete Approval',
                      'Permanently delete this approval and all its records?'
                    )
                  }
                >
                  <Text style={styles.btnDangerOutlineText}>Delete</Text>
                </Pressable>
              )}

              {!isOwner && approval.owner_deleted && isOrgAdmin && (
                <Pressable
                  style={[styles.actionBtn, styles.btnPrimary]}
                  disabled={takeOwnershipMutation.isPending}
                  onPress={() =>
                    Alert.alert(
                      'Take Over Ownership',
                      'The original owner account was deleted. Take over ownership of this approval?',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Take Over',
                          onPress: () => takeOwnershipMutation.mutate(),
                        },
                      ]
                    )
                  }
                >
                  {takeOwnershipMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.btnPrimaryText}>Take Over Ownership</Text>
                  )}
                </Pressable>
              )}

              {canExportPdf && (
                <Pressable
                  style={[styles.actionBtn, styles.btnGhost]}
                  disabled={exportingPdf}
                  onPress={async () => {
                    setExportingPdf(true);
                    try {
                      await approvalsApi.exportPdf(approval.id, approval.request_code);
                    } catch (err) {
                      Alert.alert(
                        'Export failed',
                        err instanceof ApiError ? err.message : 'Unable to export approval PDF.'
                      );
                    } finally {
                      setExportingPdf(false);
                    }
                  }}
                >
                  {exportingPdf ? (
                    <ActivityIndicator color={colors.ink} />
                  ) : (
                    <Text style={styles.btnGhostText}>Export PDF</Text>
                  )}
                </Pressable>
              )}
            </View>
          )}
        </View>

        {/* Post-Event Report */}
        {approval.post_event_report_required && (
          <View style={styles.card}>
            <View style={styles.topRow}>
              <Text style={styles.sectionTitle}>
                Post-Event Report{approval.finance_required ? ' · Finance' : ''}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.brand }}>
                {approval.post_event_report_status === 'completed'
                  ? 'Completed'
                  : approval.post_event_report_status === 'under_review'
                    ? 'Under Review'
                    : approval.post_event_report_status === 'changes_requested'
                      ? 'Changes Requested'
                      : approval.post_event_report_status === 'rejected'
                        ? 'Rejected'
                        : approval.post_event_report_active
                          ? 'Awaiting Submission'
                          : 'Inactive'}
              </Text>
            </View>
            <Text style={styles.muted}>
              Current reviewer:{' '}
              {activePostEventStep?.reviewer_name ||
                approval.post_event_reviewer_name ||
                'Assigned Reviewer'}
              {activePostEventStep?.reviewer_role || approval.post_event_reviewer_role
                ? ` (${activePostEventStep?.reviewer_role || approval.post_event_reviewer_role})`
                : ''}
            </Text>

            {approval.post_event_steps && approval.post_event_steps.length > 0 && (
              <View style={{ marginTop: spacing[2], gap: 6 }}>
                {approval.post_event_steps.map((step, idx) => (
                  <View key={step.id} style={styles.summaryRow}>
                    <Text style={styles.summaryKey}>
                      {idx + 1}. {step.reviewer_name} ({step.reviewer_role})
                    </Text>
                    <Text style={styles.summaryVal}>{step.status.replace('_', ' ')}</Text>
                  </View>
                ))}
              </View>
            )}

            {!approval.post_event_report_active && approval.status !== 'completed' ? (
              <Text style={[styles.muted, { marginTop: spacing[2] }]}>
                {approval.status !== 'approved'
                  ? 'Inactive until all pre-event approvals are granted.'
                  : `Locked until the event date (${approval.event_date}).`}
              </Text>
            ) : (
              <View style={{ marginTop: spacing[2], gap: spacing[2] }}>
                {approval.post_event_report_comment ? (
                  <Text style={styles.muted}>
                    Reviewer note: {approval.post_event_report_comment}
                  </Text>
                ) : null}

                {postEventDocs.map((doc) => (
                  <View key={doc.id} style={styles.summaryRow}>
                    <Text style={styles.summaryKey}>{doc.filename}</Text>
                    <Text style={styles.summaryVal}>v{doc.version}</Text>
                  </View>
                ))}

                {approval.finance_required && (
                  <View
                    style={{
                      marginTop: spacing[2],
                      padding: spacing[2],
                      borderRadius: radius.md,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceSubtle,
                      gap: 6,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.ink }}>
                      Bills &amp; Receipts (Finance Verification)
                    </Text>
                    {financeBillDocs.length === 0 ? (
                      <Text style={styles.muted}>No bills or receipts uploaded yet.</Text>
                    ) : (
                      financeBillDocs.map((bill) => (
                        <View key={bill.id} style={styles.summaryRow}>
                          <Text style={styles.summaryKey}>{bill.filename}</Text>
                          {isOwner &&
                          approval.post_event_report_status !== 'under_review' &&
                          approval.post_event_report_status !== 'completed' ? (
                            <Pressable
                              onPress={() => postEventBillDeleteMutation.mutate(bill.id)}
                            >
                              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.danger }}>
                                Remove
                              </Text>
                            </Pressable>
                          ) : (
                            <Text style={styles.summaryVal}>
                              {(bill.size_bytes / 1024).toFixed(1)} KB
                            </Text>
                          )}
                        </View>
                      ))
                    )}
                    {isOwner &&
                      approval.status === 'approved' &&
                      approval.post_event_report_status !== 'under_review' &&
                      approval.post_event_report_status !== 'completed' && (
                        <Pressable
                          style={[styles.actionBtn, styles.btnGhost]}
                          disabled={postEventBillsUploadMutation.isPending}
                          onPress={() => postEventBillsUploadMutation.mutate()}
                        >
                          <Text style={styles.btnGhostText}>
                            {postEventBillsUploadMutation.isPending
                              ? 'Uploading...'
                              : '+ Upload Bills / Receipts'}
                          </Text>
                        </Pressable>
                      )}
                  </View>
                )}

                {isOwner &&
                  approval.status === 'approved' &&
                  approval.post_event_report_status !== 'under_review' &&
                  approval.post_event_report_status !== 'completed' && (
                    <View style={styles.actionWrap}>
                      <Pressable
                        style={[styles.actionBtn, styles.btnGhost]}
                        disabled={postEventUploadMutation.isPending}
                        onPress={() => postEventUploadMutation.mutate()}
                      >
                        <Text style={styles.btnGhostText}>
                          {postEventUploadMutation.isPending
                            ? 'Uploading...'
                            : postEventDocs.length > 0
                              ? 'Upload New Report'
                              : 'Upload Post-Event Report'}
                        </Text>
                      </Pressable>
                      {postEventDocs.length > 0 && (
                        <Pressable
                          style={[
                            styles.actionBtn,
                            styles.btnPrimary,
                            Boolean(approval.finance_required) &&
                              financeBillDocs.length === 0 && { opacity: 0.5 },
                          ]}
                          disabled={
                            postEventSubmitMutation.isPending ||
                            (Boolean(approval.finance_required) &&
                              financeBillDocs.length === 0)
                          }
                          onPress={() => postEventSubmitMutation.mutate()}
                        >
                          <Text style={styles.btnPrimaryText}>
                            {postEventSubmitMutation.isPending
                              ? 'Submitting...'
                              : approval.finance_required
                                ? 'Submit Report & Bills'
                                : 'Submit Report for Review'}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  )}

                {isPostEventReviewer &&
                  approval.post_event_report_status === 'under_review' && (
                    <View style={styles.actionWrap}>
                      <Pressable
                        style={[styles.actionBtn, styles.btnSuccess]}
                        onPress={() => setPostEventModal('approve')}
                      >
                        <Text style={styles.btnPrimaryText}>Accept Report</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.actionBtn, styles.btnWarning]}
                        onPress={() => setPostEventModal('request-changes')}
                      >
                        <Text style={styles.btnWarningText}>Request Changes</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.actionBtn, styles.btnDanger]}
                        onPress={() => setPostEventModal('reject')}
                      >
                        <Text style={styles.btnPrimaryText}>Reject Report</Text>
                      </Pressable>
                    </View>
                  )}
              </View>
            )}
          </View>
        )}

        {/* Workspace Sections */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Case File Sections</Text>
          <View style={styles.navGrid}>
            <SectionNavTile
              title="Documents"
              count={approval.documents.length}
              subtitle="PDF & attachments"
              onPress={() => router.push(`/(app)/approvals/${approval.id}/document`)}
            />
            <SectionNavTile
              title="Requirements"
              count={approval.requirements.length}
              subtitle="Logistical, Financial, Admin"
              onPress={() => router.push(`/(app)/approvals/${approval.id}/requirements`)}
            />
            <SectionNavTile
              title="Comments"
              count={approval.comments.length}
              subtitle="Threaded discussion"
              onPress={() => router.push(`/(app)/approvals/${approval.id}/comments`)}
            />
            <SectionNavTile
              title="Activity"
              count={approval.activity.length}
              subtitle="Audit timeline"
              onPress={() => router.push(`/(app)/approvals/${approval.id}/activity`)}
            />
            <SectionNavTile
              title="Signatures"
              count={approval.signatures.length}
              subtitle="RSA-PSS verification"
              onPress={() => router.push(`/(app)/approvals/${approval.id}/signatures`)}
            />
          </View>
        </View>

        {/* Event Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Event Summary</Text>
          {summaryEntries.length === 0 ? (
            <Text style={styles.muted}>No structured summary provided.</Text>
          ) : (
            summaryEntries.map(([key, val]) => (
              <View key={key} style={styles.summaryRow}>
                <Text style={styles.summaryKey}>{key.replace(/_/g, ' ')}</Text>
                <Text style={styles.summaryVal}>
                  {Array.isArray(val) ? val.join(', ') : String(val)}
                </Text>
              </View>
            ))
          )}

          {approval.important_dates?.length > 0 && (
            <View style={styles.datesBox}>
              <Text style={styles.datesHeading}>Important Dates</Text>
              {approval.important_dates.map((d, idx) => (
                <View key={`${d.label}-${idx}`} style={styles.dateRow}>
                  <Text style={styles.dateLabel}>{d.label}</Text>
                  <Text style={styles.dateVal}>{d.date}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Approval Workflow Stepper */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Approval Process</Text>
            {currentSteps.length > 0 && (
              <Pressable
                onPress={() => {
                  setSelectedMember(null);
                  setReassignStep(currentSteps[0]);
                }}
              >
                <Text style={styles.linkText}>Reassign Reviewer</Text>
              </Pressable>
            )}
          </View>
          <ApprovalStepper steps={approval.steps} />
        </View>
      </ScrollView>

      {/* Decision Confirmation Modal */}
      <Modal
        visible={decisionModal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setDecisionModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {decisionModal === 'approve'
                ? 'Confirm Approval'
                : decisionModal === 'request-changes'
                  ? 'Request Changes'
                  : 'Confirm Rejection'}
            </Text>
            <Text style={styles.modalDesc}>
              {decisionModal === 'approve'
                ? 'This records your decision on the workflow stage and generates a cryptographic signature if required by the organization.'
                : decisionModal === 'request-changes'
                  ? 'Explain what the requester needs to update before resubmitting.'
                  : 'Provide a clear reason for rejecting this approval request.'}
            </Text>
            <TextInput
              style={styles.modalInput}
              multiline
              numberOfLines={4}
              placeholder={
                decisionModal === 'approve'
                  ? 'Optional approval note...'
                  : 'Required comment explaining your decision...'
              }
              placeholderTextColor={colors.textMuted}
              value={decisionComment}
              onChangeText={setDecisionComment}
            />
            <TextInput
              style={[styles.modalInput, { minHeight: 46, marginTop: spacing[2], letterSpacing: 4 }]}
              secureTextEntry
              keyboardType="number-pad"
              maxLength={6}
              placeholder="6-digit reviewer passcode"
              placeholderTextColor={colors.textMuted}
              value={decisionPasscode}
              onChangeText={(t) => setDecisionPasscode(t.replace(/\D/g, '').slice(0, 6))}
            />
            <View style={styles.modalBtns}>
              <Pressable
                style={styles.modalCancel}
                onPress={() => {
                  setDecisionModal(null);
                  setDecisionPasscode('');
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalConfirm,
                  decisionModal === 'reject'
                    ? styles.btnDanger
                    : decisionModal === 'request-changes'
                      ? styles.btnWarning
                      : styles.btnSuccess,
                ]}
                disabled={decisionMutation.isPending}
                onPress={() => {
                  if (decisionModal !== 'approve' && !decisionComment.trim()) {
                    Alert.alert('Comment required', 'Please enter a comment before submitting.');
                    return;
                  }
                  if (!/^\d{6}$/.test(decisionPasscode)) {
                    Alert.alert(
                      'Passcode required',
                      'Please enter your 6-digit reviewer passcode.'
                    );
                    return;
                  }
                  decisionMutation.mutate({
                    action: decisionModal!,
                    passcode: decisionPasscode,
                    comment: decisionComment.trim() || undefined,
                  });
                }}
              >
                {decisionMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text
                    style={
                      decisionModal === 'request-changes'
                        ? styles.btnWarningText
                        : styles.btnPrimaryText
                    }
                  >
                    Confirm
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Reassign Reviewer Modal */}
      <Modal
        visible={reassignStep !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setReassignStep(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reassign Reviewer</Text>
            <Text style={styles.modalDesc}>
              Stage: {reassignStep?.reviewer_role} (currently {reassignStep?.reviewer_name})
            </Text>
            <ScrollView style={{ maxHeight: 240, marginVertical: spacing[3] }}>
              {(membersQuery.data ?? []).map((member) => {
                const active = selectedMember?.id === member.id;
                return (
                  <Pressable
                    key={member.id}
                    style={[styles.memberOption, active && styles.memberOptionActive]}
                    onPress={() => setSelectedMember(member)}
                  >
                    <Text style={styles.memberName}>{member.full_name}</Text>
                    <Text style={styles.memberRole}>
                      {member.role} · {member.department}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.modalBtns}>
              <Pressable style={styles.modalCancel} onPress={() => setReassignStep(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalConfirm, styles.btnPrimary, !selectedMember && { opacity: 0.5 }]}
                disabled={!selectedMember || reassignMutation.isPending}
                onPress={() => selectedMember && reassignMutation.mutate(selectedMember)}
              >
                {reassignMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.btnPrimaryText}>Reassign</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      {/* Edit Approval Details Modal */}
      <Modal
        visible={editOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Approval Details</Text>
            <TextInput
              style={[styles.modalInput, { minHeight: 44, marginTop: spacing[3] }]}
              placeholder="Title"
              placeholderTextColor={colors.textMuted}
              value={editTitle}
              onChangeText={setEditTitle}
            />
            <TextInput
              style={[styles.modalInput, { minHeight: 44, marginTop: spacing[2] }]}
              placeholder="Event Type"
              placeholderTextColor={colors.textMuted}
              value={editEventType}
              onChangeText={setEditEventType}
            />
            <TextInput
              style={[styles.modalInput, { minHeight: 44, marginTop: spacing[2] }]}
              placeholder="Event Date"
              placeholderTextColor={colors.textMuted}
              value={editEventDate}
              onChangeText={setEditEventDate}
            />
            <TextInput
              style={[styles.modalInput, { minHeight: 44, marginTop: spacing[2] }]}
              placeholder="Venue"
              placeholderTextColor={colors.textMuted}
              value={editVenue}
              onChangeText={setEditVenue}
            />
            <View style={styles.modalBtns}>
              <Pressable style={styles.modalCancel} onPress={() => setEditOpen(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalConfirm, styles.btnPrimary]}
                disabled={editMutation.isPending || !editTitle.trim()}
                onPress={() => editMutation.mutate()}
              >
                {editMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.btnPrimaryText}>Save</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      {/* Cancel Approval Modal */}
      <Modal
        visible={cancelOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCancelOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cancel Approval?</Text>
            <Text style={styles.modalDesc}>
              This will mark {approval.request_code} as cancelled by owner and notify everyone linked to the approval flow.
            </Text>
            <TextInput
              style={styles.modalInput}
              multiline
              numberOfLines={3}
              placeholder="Reason for cancellation (required)..."
              placeholderTextColor={colors.textMuted}
              value={cancelReason}
              onChangeText={setCancelReason}
            />
            <View style={styles.modalBtns}>
              <Pressable style={styles.modalCancel} onPress={() => setCancelOpen(false)}>
                <Text style={styles.modalCancelText}>Back</Text>
              </Pressable>
              <Pressable
                style={[styles.modalConfirm, styles.btnDanger]}
                disabled={lifecycleMutation.isPending}
                onPress={() => {
                  if (!cancelReason.trim()) {
                    Alert.alert('Reason required', 'Please provide a reason for cancelling.');
                    return;
                  }
                  lifecycleMutation.mutate('cancel');
                }}
              >
                {lifecycleMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.btnPrimaryText}>Confirm Cancel</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={postEventModal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPostEventModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {postEventModal === 'approve'
                ? 'Accept Post-Event Report'
                : postEventModal === 'request-changes'
                  ? 'Request Report Changes'
                  : 'Reject Post-Event Report'}
            </Text>
            <Text style={styles.modalDesc}>
              {postEventModal === 'approve'
                ? 'This records your digital signature and marks the approval as Completed.'
                : postEventModal === 'request-changes'
                  ? 'Explain what the owner needs to revise in the post-event report.'
                  : 'Provide a clear reason for rejecting the post-event report.'}
            </Text>
            <TextInput
              style={styles.modalInput}
              multiline
              numberOfLines={4}
              placeholder={
                postEventModal === 'approve'
                  ? 'Optional note...'
                  : 'Required comment explaining your decision...'
              }
              placeholderTextColor={colors.textMuted}
              value={postEventComment}
              onChangeText={setPostEventComment}
            />
            <TextInput
              style={[styles.modalInput, { minHeight: 46, marginTop: spacing[2], letterSpacing: 4 }]}
              secureTextEntry
              keyboardType="number-pad"
              maxLength={6}
              placeholder="6-digit reviewer passcode"
              placeholderTextColor={colors.textMuted}
              value={postEventPasscode}
              onChangeText={(t) => setPostEventPasscode(t.replace(/\D/g, '').slice(0, 6))}
            />
            <View style={styles.modalBtns}>
              <Pressable
                style={styles.modalCancel}
                onPress={() => {
                  setPostEventModal(null);
                  setPostEventPasscode('');
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalConfirm,
                  postEventModal === 'reject'
                    ? styles.btnDanger
                    : postEventModal === 'request-changes'
                      ? styles.btnWarning
                      : styles.btnSuccess,
                ]}
                disabled={postEventDecisionMutation.isPending}
                onPress={() => {
                  if (postEventModal !== 'approve' && !postEventComment.trim()) {
                    Alert.alert('Comment required', 'Please enter a comment before submitting.');
                    return;
                  }
                  if (!/^\d{6}$/.test(postEventPasscode)) {
                    Alert.alert(
                      'Passcode required',
                      'Please enter your 6-digit reviewer passcode.'
                    );
                    return;
                  }
                  postEventDecisionMutation.mutate({
                    action: postEventModal!,
                    passcode: postEventPasscode,
                    comment: postEventComment.trim() || undefined,
                  });
                }}
              >
                {postEventDecisionMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text
                    style={
                      postEventModal === 'request-changes'
                        ? styles.btnWarningText
                        : styles.btnPrimaryText
                    }
                  >
                    Confirm
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  const { styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function SectionNavTile({
  title,
  count,
  subtitle,
  onPress,
}: {
  title: string;
  count: number;
  subtitle: string;
  onPress: () => void;
}) {
  const { styles } = useThemedStyles(createStyles);
  return (
    <Pressable style={styles.navTile} onPress={onPress}>
      <View style={styles.navTileTop}>
        <Text style={styles.navTileTitle}>{title}</Text>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{count}</Text>
        </View>
      </View>
      <Text style={styles.navTileSub} numberOfLines={1}>
        {subtitle}
      </Text>
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing[4], gap: spacing[3], paddingBottom: spacing[8] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 12, fontWeight: '700', color: colors.brand },
  title: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginTop: spacing[2] },
  subTitle: { fontSize: 13, color: colors.textSecondary, marginTop: spacing[1] },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing[4],
    gap: spacing[3],
  },
  metaItem: { width: '46%' },
  metaLabel: { fontSize: 11, color: colors.textMuted, textTransform: 'uppercase', fontWeight: '600' },
  metaValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '500', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing[3] },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  linkText: { fontSize: 13, fontWeight: '600', color: colors.brand },
  actionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  actionBtn: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnPrimary: { backgroundColor: colors.brand },
  btnSuccess: { backgroundColor: colors.success },
  btnWarning: { backgroundColor: colors.warningBg, borderWidth: 1, borderColor: colors.warning },
  btnDanger: { backgroundColor: colors.danger },
  btnGhost: { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.border },
  btnDangerOutline: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  btnPrimaryText: { color: colors.white, fontWeight: '600', fontSize: 14 },
  btnWarningText: { color: colors.warning, fontWeight: '600', fontSize: 14 },
  btnGhostText: { color: colors.textSecondary, fontWeight: '600', fontSize: 14 },
  reviewStageNote: {
    width: '100%',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
  },
  reviewStageNoteText: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  btnDangerOutlineText: { color: colors.danger, fontWeight: '600', fontSize: 14 },
  navGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  navTile: {
    width: '48%',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
  },
  navTileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navTileTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  countPill: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  countPillText: { fontSize: 12, fontWeight: '700', color: colors.brand },
  navTileSub: { fontSize: 12, color: colors.textMuted, marginTop: spacing[1] },
  muted: { fontSize: 13, color: colors.textMuted },
  summaryRow: { marginBottom: spacing[3] },
  summaryKey: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  summaryVal: { fontSize: 14, color: colors.textPrimary, marginTop: 2, lineHeight: 20 },
  datesBox: {
    marginTop: spacing[2],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing[2],
  },
  datesHeading: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dateLabel: { fontSize: 13, color: colors.textSecondary },
  dateVal: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 33, 43, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  modalDesc: { fontSize: 13, color: colors.textSecondary, marginTop: spacing[1] },
  modalInput: {
    marginTop: spacing[3],
    minHeight: 96,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.textPrimary,
    textAlignVertical: 'top',
    backgroundColor: colors.surfaceSubtle,
  },
  modalBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing[2],
    marginTop: spacing[4],
  },
  modalCancel: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
  },
  modalCancelText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  modalConfirm: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
  },
  memberOption: {
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[2],
  },
  memberOptionActive: {
    borderColor: colors.brand,
    backgroundColor: colors.brandSoft,
  },
  memberName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  memberRole: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
