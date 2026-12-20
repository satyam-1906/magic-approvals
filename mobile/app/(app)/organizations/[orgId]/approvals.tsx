import React, { useState } from 'react';
import { FlatList, LayoutAnimation, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, UIManager, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { approvalsApi } from '../../../../src/api/approvals';
import { organizationsApi } from '../../../../src/api/organizations';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../../../../src/components/ScreenState';
import { ApprovalStatusBadge } from '../../../../src/components/StatusBadge';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';
import type { ApprovalStatus } from '../../../../src/types/models';

const STATUS_CHIPS: { value: 'all' | ApprovalStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'changes_requested', label: 'Changes' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export default function OrganizationApprovalsScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { orgId } = useLocalSearchParams<{ orgId: string }>();
  const router = useRouter();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | ApprovalStatus>('all');
  const [sort, setSort] = useState<'updated_desc' | 'title_asc'>('updated_desc');

  const { data: org } = useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => organizationsApi.get(orgId!),
    enabled: Boolean(orgId),
  });

  const {
    data: approvals,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['approvals', orgId, search, status, sort],
    queryFn: () =>
      approvalsApi.list(orgId!, {
        search: search.trim() || undefined,
        status,
        sort,
        limit: 100,
      }),
    enabled: Boolean(orgId),
  });

  const canCreate =
    org?.current_user_permissions?.includes('approvals:create') ?? false;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          {org?.name ? `${org.short_code} · Approvals` : 'Approvals'}
        </Text>
        <Pressable
          onPress={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            void Haptics.selectionAsync();
            setSort((s) => (s === 'updated_desc' ? 'title_asc' : 'updated_desc'));
          }}
          style={({ pressed }) => [styles.iconBtn, pressed && { transform: [{ scale: 0.92 }], opacity: 0.8 }]}
          accessibilityLabel="Toggle sort order"
        >
          <Ionicons name="swap-vertical" size={18} color={colors.ink} />
        </Pressable>
      </View>

      <View style={styles.filtersWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={colors.inkMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search title, code, or owner..."
            placeholderTextColor={colors.inkMuted}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {STATUS_CHIPS.map((chip) => {
            const active = status === chip.value;
            return (
              <Pressable
                key={chip.value}
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  void Haptics.selectionAsync();
                  setStatus(chip.value);
                }}
                style={({ pressed }) => [
                  styles.chip,
                  active && styles.chipActive,
                  pressed && { transform: [{ scale: 0.95 }] },
                ]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={{ padding: spacing.lg }}>
          <LoadingSkeleton count={4} />
        </View>
      ) : error ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        </View>
      ) : (
        <FlatList
          data={approvals ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.brand}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="document-text-outline"
              title="No matching approvals"
              description="Adjust your search or status filter, or create a new approval request."
              actionLabel={canCreate ? 'Create Approval' : undefined}
              onAction={
                canCreate
                  ? () => router.push('/(app)/approvals/create')
                  : undefined
              }
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/(app)/approvals/${item.id}`)}
            >
              <View style={styles.cardTop}>
                <Text style={styles.code}>{item.request_code}</Text>
                <ApprovalStatusBadge status={item.status} />
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>
                {item.owner_name} · {item.event_date} · {item.venue}
              </Text>
              {item.current_reviewer && (
                <Text style={styles.reviewer}>
                  Current: {item.current_reviewer}
                </Text>
              )}
            </Pressable>
          )}
        />
      )}

      {canCreate && (
        <Pressable
          style={styles.fab}
          onPress={() => router.push('/(app)/approvals/create')}
          accessibilityLabel="Create new approval"
        >
          <Ionicons name="add" size={26} color="#FFFFFF" />
        </Pressable>
      )}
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
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  filtersWrap: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13, color: colors.ink },
  chipsRow: { gap: spacing.xs + 2 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  chipActive: { backgroundColor: colors.brand },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.inkSecondary },
  chipTextActive: { color: '#FFFFFF' },
  listContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 96 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 5,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  code: { fontSize: 11, fontWeight: '600', color: colors.inkMuted },
  cardTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  cardMeta: { fontSize: 12, color: colors.inkSecondary },
  reviewer: { fontSize: 12, fontWeight: '500', color: colors.brand, marginTop: 2 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
