import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../../../../src/api/client';
import { metricsApi } from '../../../../src/api/metrics';
import { ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';

export default function OrganizationMetricsScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { orgId } = useLocalSearchParams<{ orgId: string }>();

  const metricsQuery = useQuery({
    queryKey: ['org-metrics', orgId],
    queryFn: () => metricsApi.getOrgMetrics(orgId!),
    enabled: Boolean(orgId),
  });

  if (metricsQuery.isLoading) return <LoadingState label="Loading metrics..." />;
  if (metricsQuery.isError || !metricsQuery.data) {
    return (
      <ErrorState
        message={
          metricsQuery.error instanceof ApiError
            ? metricsQuery.error.message
            : 'Unable to load organization metrics.'
        }
        onRetry={() => metricsQuery.refetch()}
      />
    );
  }

  const m = metricsQuery.data;
  const breakdownEntries = Object.entries(m.status_breakdown || {});

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Organization Metrics' }} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={metricsQuery.isRefetching}
            onRefresh={() => metricsQuery.refetch()}
          />
        }
      >
        <View style={styles.grid}>
          <KpiCard label="Total Approvals" value={String(m.total_approvals)} />
          <KpiCard label="Pending" value={String(m.pending_approvals)} accent={colors.brand} />
          <KpiCard label="Approved" value={String(m.approved_approvals)} accent={colors.success} />
          <KpiCard label="Rejected" value={String(m.rejected_approvals)} accent={colors.danger} />
          <KpiCard label="Completion Rate" value={`${m.completion_rate_pct.toFixed(1)}%`} />
          <KpiCard label="Avg Turnaround" value={`${m.avg_approval_hours.toFixed(1)}h`} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Status Breakdown</Text>
          {breakdownEntries.length === 0 ? (
            <Text style={styles.muted}>No approval data yet.</Text>
          ) : (
            breakdownEntries.map(([status, count]) => {
              const pct = m.total_approvals > 0 ? Math.round((count / m.total_approvals) * 100) : 0;
              return (
                <View key={status} style={styles.barRow}>
                  <View style={styles.barHeader}>
                    <Text style={styles.barLabel}>{status.replace(/_/g, ' ')}</Text>
                    <Text style={styles.barVal}>
                      {count} ({pct}%)
                    </Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${pct}%` }]} />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function KpiCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  const { styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.kpiCard}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={[styles.kpiValue, accent ? { color: accent } : null]}>{value}</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing[4], gap: spacing[4] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  kpiCard: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
  },
  kpiLabel: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  kpiValue: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginTop: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[3],
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  muted: { fontSize: 13, color: colors.textMuted },
  barRow: { gap: 4 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: { fontSize: 13, color: colors.textSecondary, textTransform: 'capitalize' },
  barVal: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  barTrack: {
    height: 8,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  barFill: { height: 8, backgroundColor: colors.brand, borderRadius: radius.pill },
});
