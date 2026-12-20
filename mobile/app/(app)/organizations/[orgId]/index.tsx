import React from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../../src/api/approvals';
import { organizationsApi } from '../../../../src/api/organizations';
import { ErrorState, LoadingSkeleton } from '../../../../src/components/ScreenState';
import { ApprovalStatusBadge } from '../../../../src/components/StatusBadge';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';

export default function OrganizationDashboardScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { orgId } = useLocalSearchParams<{ orgId: string }>();
  const router = useRouter();

  const {
    data: org,
    isLoading: orgLoading,
    error: orgError,
    refetch: refetchOrg,
  } = useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => organizationsApi.get(orgId!),
    enabled: Boolean(orgId),
  });

  const {
    data: approvals,
    isLoading: aprLoading,
    refetch: refetchAprs,
    isRefetching,
  } = useQuery({
    queryKey: ['approvals', orgId],
    queryFn: () => approvalsApi.list(orgId!, { limit: 20 }),
    enabled: Boolean(orgId),
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          {org?.name ?? 'Organization'}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetchOrg();
              void refetchAprs();
            }}
            tintColor={colors.brand}
          />
        }
      >
        {orgLoading || aprLoading ? (
          <LoadingSkeleton count={3} />
        ) : orgError ? (
          <ErrorState message={orgError.message} onRetry={() => void refetchOrg()} />
        ) : org ? (
          <>
            <View style={styles.heroCard}>
              <Text style={styles.inst}>
                {org.org_type} · {org.institution}
              </Text>
              <Text style={styles.orgName}>{org.name}</Text>
              {org.description ? (
                <Text style={styles.desc}>{org.description}</Text>
              ) : null}
            </View>

            {/* Navigation Grid */}
            <View style={styles.navGrid}>
              <Pressable
                style={styles.navTile}
                onPress={() => router.push(`/(app)/organizations/${org.id}/approvals`)}
              >
                <Ionicons name="document-text-outline" size={20} color={colors.brand} />
                <Text style={styles.navLabel}>Approvals</Text>
              </Pressable>
              <Pressable
                style={styles.navTile}
                onPress={() => router.push(`/(app)/organizations/${org.id}/calendar`)}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.brand} />
                <Text style={styles.navLabel}>Calendar</Text>
              </Pressable>
              <Pressable
                style={styles.navTile}
                onPress={() => router.push(`/(app)/organizations/${org.id}/team`)}
              >
                <Ionicons name="people-outline" size={20} color={colors.brand} />
                <Text style={styles.navLabel}>Team</Text>
              </Pressable>
              <Pressable
                style={styles.navTile}
                onPress={() => router.push(`/(app)/organizations/${org.id}/metrics`)}
              >
                <Ionicons name="bar-chart-outline" size={20} color={colors.brand} />
                <Text style={styles.navLabel}>Metrics</Text>
              </Pressable>
              <Pressable
                style={styles.navTile}
                onPress={() => router.push(`/(app)/organizations/${org.id}/settings`)}
              >
                <Ionicons name="settings-outline" size={20} color={colors.brand} />
                <Text style={styles.navLabel}>Settings</Text>
              </Pressable>
            </View>

            {/* Recent Approvals */}
            <View style={{ gap: spacing.md }}>
              <Text style={styles.sectionTitle}>Recently Updated</Text>
              {!approvals || approvals.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No approvals yet.</Text>
                </View>
              ) : (
                approvals.slice(0, 6).map((item) => (
                  <Pressable
                    key={item.id}
                    style={styles.aprCard}
                    onPress={() => router.push(`/(app)/approvals/${item.id}`)}
                  >
                    <View style={styles.aprTop}>
                      <Text style={styles.reqCode}>{item.request_code}</Text>
                      <ApprovalStatusBadge status={item.status} />
                    </View>
                    <Text style={styles.aprTitle}>{item.title}</Text>
                    <Text style={styles.aprMeta}>
                      {item.owner_name} · {item.event_date}
                    </Text>
                  </Pressable>
                ))
              )}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: colors.ink },
  container: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 32 },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 4,
  },
  inst: { fontSize: 11, fontWeight: '600', color: colors.inkMuted },
  orgName: { fontSize: 20, fontWeight: '700', color: colors.ink },
  desc: { fontSize: 13, color: colors.inkSecondary, marginTop: 4, lineHeight: 18 },
  navGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  navTile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 6,
  },
  navLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  emptyText: { fontSize: 13, color: colors.inkMuted },
  aprCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 4,
  },
  aprTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reqCode: { fontSize: 11, color: colors.inkMuted, fontWeight: '600' },
  aprTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  aprMeta: { fontSize: 12, color: colors.inkSecondary },
});
