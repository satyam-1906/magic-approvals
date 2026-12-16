import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../../src/api/client';
import { notificationsApi } from '../../src/api/notifications';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenState';
import { VerificationBanner } from '../../src/components/VerificationBanner';
import { colors, radius, spacing } from '../../src/theme/tokens';
import type { NotificationItem } from '../../src/types/models';

export default function NotificationsScreen() {
  const queryClient = useQueryClient();

  const notifQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handlePress = (item: NotificationItem) => {
    if (!item.is_read) {
      markReadMutation.mutate(item.id);
    }
    if (item.link) {
      const match = item.link.match(/approvals\/([a-f0-9-]+)/i);
      if (match?.[1]) {
        router.push(`/(app)/approvals/${match[1]}`);
      }
    }
  };

  if (notifQuery.isLoading) return <LoadingState label="Loading notifications..." />;
  if (notifQuery.isError) {
    return (
      <ErrorState
        message={
          notifQuery.error instanceof ApiError
            ? notifQuery.error.message
            : 'Unable to load notifications.'
        }
        onRetry={() => notifQuery.refetch()}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        <Text style={styles.subtitle}>
          {(notifQuery.data ?? []).filter((n) => !n.is_read).length} unread
        </Text>
      </View>

      <FlatList
        data={notifQuery.data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<VerificationBanner />}
        refreshControl={
          <RefreshControl
            refreshing={notifQuery.isRefetching}
            onRefresh={() => notifQuery.refetch()}
          />
        }
        ListEmptyComponent={
          <EmptyState
            title="All caught up"
            subtitle="Approval updates, assignments, and comments will appear here."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            style={[styles.card, !item.is_read && styles.unreadCard]}
            onPress={() => handlePress(item)}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              {!item.is_read && <View style={styles.dot} />}
            </View>
            <Text style={styles.itemBody}>{item.body}</Text>
            <Text style={styles.itemDate}>
              {new Date(item.created_at).toLocaleString()}
            </Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.textPrimary },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[1],
  },
  unreadCard: {
    borderColor: colors.brand,
    backgroundColor: colors.brandSoft,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand, marginLeft: spacing[2] },
  itemBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  itemDate: { fontSize: 11, color: colors.textMuted, marginTop: spacing[1] },
});
