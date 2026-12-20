import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../../src/api/client';
import { notificationsApi } from '../../src/api/notifications';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenState';
import { VerificationBanner } from '../../src/components/VerificationBanner';
import { radius, spacing, type ThemeColors } from '../../src/theme/tokens';
import { useThemedStyles } from '../../src/theme/useThemedStyles';
import type { NotificationItem } from '../../src/types/models';

export default function NotificationsScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const queryClient = useQueryClient();

  const notifQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const prev = queryClient.getQueryData<NotificationItem[]>(['notifications']);
      queryClient.setQueryData<NotificationItem[]>(
        ['notifications'],
        (old: NotificationItem[] | undefined) =>
          old?.map((n: NotificationItem) => (n.id === id ? { ...n, is_read: true } : n))
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['notifications'], ctx.prev);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onMutate: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const prev = queryClient.getQueryData<NotificationItem[]>(['notifications']);
      queryClient.setQueryData<NotificationItem[]>(
        ['notifications'],
        (old: NotificationItem[] | undefined) =>
          old?.map((n: NotificationItem) => ({ ...n, is_read: true }))
      );
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['notifications'], ctx.prev);
      Alert.alert(
        'Error',
        err instanceof ApiError ? err.message : 'Unable to mark all notifications as read.'
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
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

  const unreadCount = (notifQuery.data ?? []).filter((n) => !n.is_read).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Notifications</Text>
          <Text style={styles.subtitle}>{unreadCount} unread</Text>
        </View>
        {unreadCount > 0 && (
          <Pressable
            style={styles.markAllBtn}
            disabled={markAllMutation.isPending}
            onPress={() => markAllMutation.mutate()}
          >
            {markAllMutation.isPending ? (
              <ActivityIndicator color={colors.brand} size="small" />
            ) : (
              <Text style={styles.markAllText}>Mark all read</Text>
            )}
          </Pressable>
        )}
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

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  markAllBtn: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: spacing[3],
    paddingVertical: 7,
    borderRadius: radius.md,
    minWidth: 100,
    alignItems: 'center',
  },
  markAllText: { fontSize: 12, fontWeight: '700', color: colors.brand },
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
