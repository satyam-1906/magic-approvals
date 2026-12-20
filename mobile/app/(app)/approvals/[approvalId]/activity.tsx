import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../../src/api/approvals';
import { EmptyState, ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';

export default function ApprovalActivityScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { approvalId } = useLocalSearchParams<{ approvalId: string }>();

  const detailQuery = useQuery({
    queryKey: ['approval', approvalId],
    queryFn: () => approvalsApi.get(approvalId!),
    enabled: Boolean(approvalId),
  });

  if (detailQuery.isLoading) return <LoadingState label="Loading activity timeline..." />;
  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ErrorState
        message="Unable to load activity timeline."
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Activity Timeline' }} />
      <FlatList
        data={detailQuery.data.activity}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No activity yet"
            subtitle="Lifecycle events, comments, and reviewer decisions will appear here."
          />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.topRow}>
              <Text style={styles.actor}>
                {item.actor_name} · {item.actor_role}
              </Text>
              {item.is_formal_decision && (
                <View style={styles.formalBadge}>
                  <Text style={styles.formalText}>Decision</Text>
                </View>
              )}
            </View>
            <Text style={styles.message}>{item.message}</Text>
            <Text style={styles.time}>
              {item.event_type.replace(/_/g, ' ')} · {new Date(item.created_at).toLocaleString()}
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actor: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, flex: 1 },
  formalBadge: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  formalText: { fontSize: 11, fontWeight: '700', color: colors.brand },
  message: { fontSize: 14, color: colors.textSecondary, marginTop: spacing[1], lineHeight: 20 },
  time: { fontSize: 11, color: colors.textMuted, marginTop: spacing[2], textTransform: 'capitalize' },
});
