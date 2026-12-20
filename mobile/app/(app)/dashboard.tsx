import React, { useEffect } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../src/api/approvals';
import { organizationsApi } from '../../src/api/organizations';
import { BrandMark } from '../../src/components/BrandMark';
import { InvitationsButton } from '../../src/components/InvitationsModal';
import { VerificationBanner } from '../../src/components/VerificationBanner';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../../src/components/ScreenState';
import { ApprovalStatusBadge } from '../../src/components/StatusBadge';
import { useAuthStore } from '../../src/store/authStore';
import { radius, spacing, type ThemeColors } from '../../src/theme/tokens';
import { useThemedStyles } from '../../src/theme/useThemedStyles';

export default function MobileDashboardScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const router = useRouter();
  const { user, activeOrgId, setActiveOrgId } = useAuthStore();

  const {
    data: orgs,
    isLoading: orgsLoading,
    error: orgsError,
    refetch: refetchOrgs,
  } = useQuery({
    queryKey: ['organizations'],
    queryFn: organizationsApi.list,
  });

  useEffect(() => {
    if (orgs && orgs.length > 0) {
      if (!activeOrgId || !orgs.some((o) => o.id === activeOrgId)) {
        setActiveOrgId(orgs[0].id);
      }
    }
  }, [orgs, activeOrgId, setActiveOrgId]);

  const activeOrg = orgs?.find((o) => o.id === activeOrgId) ?? orgs?.[0] ?? null;

  const {
    data: approvals,
    isLoading: approvalsLoading,
    error: approvalsError,
    refetch: refetchApprovals,
    isRefetching,
  } = useQuery({
    queryKey: ['approvals', activeOrg?.id],
    queryFn: () => approvalsApi.list(activeOrg!.id, { limit: 30 }),
    enabled: Boolean(activeOrg?.id),
  });

  const { data: myInvitations } = useQuery({
    queryKey: ['my-invitations'],
    queryFn: organizationsApi.listMyInvitations,
  });

  const totalCount = approvals?.length ?? 0;
  const awaitingCount =
    approvals?.filter(
      (a) => a.status === 'submitted' || a.status === 'under_review'
    ).length ?? 0;
  const approvedCount =
    approvals?.filter((a) => a.status === 'approved').length ?? 0;
  const changesCount =
    approvals?.filter((a) => a.status === 'changes_requested').length ?? 0;

  const actionRequired =
    approvals?.filter(
      (a) =>
        a.status === 'under_review' ||
        a.status === 'submitted' ||
        a.status === 'changes_requested'
    ) ?? [];

  const canCreate =
    activeOrg?.current_user_permissions?.includes('approvals:create') ?? false;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetchOrgs();
              void refetchApprovals();
            }}
            tintColor={colors.brand}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <BrandMark compact />
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting} numberOfLines={1}>
              Hello, {user?.full_name ?? 'Reviewer'}
            </Text>
            <Text style={styles.dept} numberOfLines={1}>
              {user?.department}
            </Text>
          </View>
          <InvitationsButton />
          <Pressable
            onPress={() => router.push('/(app)/notifications')}
            style={styles.iconBtn}
            accessibilityLabel="Notifications"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.ink} />
          </Pressable>
        </View>

        {/* Active Organization Selector */}
        <VerificationBanner />
        {activeOrg ? (
          <Pressable
            style={styles.orgBanner}
            onPress={() => router.push('/(app)/organizations')}
          >
            <View style={styles.orgBadge}>
              <Text style={styles.orgCode}>{activeOrg.short_code}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.orgName} numberOfLines={1}>
                {activeOrg.name}
              </Text>
              <Text style={styles.orgRole}>
                {activeOrg.current_user_role} · {activeOrg.member_count} members
              </Text>
            </View>
            <Ionicons name="swap-horizontal" size={18} color={colors.brand} />
          </Pressable>
        ) : null}

        {/* Pending Invitations Alert */}
        {myInvitations && myInvitations.length > 0 && (
          <Pressable
            style={styles.inviteAlert}
            onPress={() => router.push('/(app)/organizations')}
          >
            <Ionicons name="mail-unread-outline" size={18} color={colors.brand} />
            <Text style={styles.inviteAlertText}>
              You have {myInvitations.length} pending organization{' '}
              {myInvitations.length === 1 ? 'invitation' : 'invitations'}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.brand} />
          </Pressable>
        )}

        {orgsLoading || approvalsLoading ? (
          <LoadingSkeleton count={3} />
        ) : orgsError || approvalsError ? (
          <ErrorState
            message={
              (orgsError || approvalsError)?.message ||
              'Unable to load dashboard.'
            }
            onRetry={() => {
              void refetchOrgs();
              void refetchApprovals();
            }}
          />
        ) : !activeOrg ? (
          <EmptyState
            icon="business-outline"
            title="No Organizations Yet"
            description="Create a new organization workspace or accept an invitation to begin."
            actionLabel="Open Organizations"
            onAction={() => router.push('/(app)/organizations')}
          />
        ) : (
          <>
            {/* KPI Summary Grid */}
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Total</Text>
                <Text style={styles.kpiVal}>{totalCount}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Awaiting</Text>
                <Text style={[styles.kpiVal, { color: colors.brand }]}>
                  {awaitingCount}
                </Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Approved</Text>
                <Text style={[styles.kpiVal, { color: colors.success }]}>
                  {approvedCount}
                </Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Changes</Text>
                <Text style={[styles.kpiVal, { color: colors.warning }]}>
                  {changesCount}
                </Text>
              </View>
            </View>

            {/* Quick Actions */}
            <View style={styles.quickRow}>
              {canCreate && (
                <Pressable
                  style={styles.primaryQuickBtn}
                  onPress={() => router.push('/(app)/approvals/create')}
                >
                  <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.primaryQuickText}>New Approval</Text>
                </Pressable>
              )}
              <Pressable
                style={styles.secondaryQuickBtn}
                onPress={() =>
                  router.push(`/(app)/organizations/${activeOrg.id}/approvals`)
                }
              >
                <Ionicons name="list-outline" size={18} color={colors.ink} />
                <Text style={styles.secondaryQuickText}>All Approvals</Text>
              </Pressable>
              <Pressable
                style={styles.secondaryQuickBtn}
                onPress={() =>
                  router.push(`/(app)/organizations/${activeOrg.id}`)
                }
              >
                <Ionicons name="grid-outline" size={18} color={colors.ink} />
                <Text style={styles.secondaryQuickText}>Workspace</Text>
              </Pressable>
            </View>

            {/* Action Required Section */}
            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>Action Required</Text>
                <Text style={styles.sectionCount}>{actionRequired.length}</Text>
              </View>

              {actionRequired.length === 0 ? (
                <View style={styles.calmCard}>
                  <Text style={styles.calmText}>
                    No approvals currently awaiting review in {activeOrg.name}.
                  </Text>
                </View>
              ) : (
                <View style={{ gap: spacing.md }}>
                  {actionRequired.slice(0, 6).map((item) => (
                    <Pressable
                      key={item.id}
                      style={styles.approvalCard}
                      onPress={() =>
                        router.push(`/(app)/approvals/${item.id}`)
                      }
                    >
                      <View style={styles.cardTop}>
                        <Text style={styles.reqCode}>{item.request_code}</Text>
                        <ApprovalStatusBadge status={item.status} />
                      </View>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.cardMeta}>
                        {item.event_date} · {item.venue}
                      </Text>
                      {item.current_reviewer && (
                        <Text style={styles.reviewerLine}>
                          Stage: {item.current_reviewer}
                        </Text>
                      )}
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  container: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  greeting: { fontSize: 17, fontWeight: '700', color: colors.ink },
  dept: { fontSize: 12, color: colors.inkMuted },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  orgBadge: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgCode: { fontSize: 12, fontWeight: '700', color: colors.brand },
  orgName: { fontSize: 14, fontWeight: '600', color: colors.ink },
  orgRole: { fontSize: 12, color: colors.inkSecondary },
  inviteAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  inviteAlertText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand,
  },
  kpiGrid: { flexDirection: 'row', gap: spacing.sm },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  kpiLabel: { fontSize: 11, color: colors.inkMuted },
  kpiVal: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 2,
  },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  primaryQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
  },
  primaryQuickText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  secondaryQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  secondaryQuickText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  section: { gap: spacing.md },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  sectionCount: { fontSize: 12, fontWeight: '600', color: colors.inkMuted },
  calmCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  calmText: { fontSize: 13, color: colors.inkSecondary },
  approvalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reqCode: { fontSize: 11, fontWeight: '600', color: colors.inkMuted },
  cardTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  cardMeta: { fontSize: 12, color: colors.inkSecondary },
  reviewerLine: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.brand,
    marginTop: 2,
  },
});
