import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../../src/api/approvals';
import { organizationsApi } from '../../../../src/api/organizations';
import { ErrorState, LoadingSkeleton } from '../../../../src/components/ScreenState';
import { useThemeStore } from '../../../../src/store/themeStore';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';
import type { ApprovalListItem } from '../../../../src/types/models';
import { fromDateKey, parseEventDateKeys, toDateKey } from '../../../../src/utils/calendarDate';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function OrganizationCalendarScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { orgId } = useLocalSearchParams<{ orgId: string }>();
  const router = useRouter();
  const theme = useThemeStore((s) => s.colors);

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);

  const orgQuery = useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => organizationsApi.get(orgId!),
    enabled: Boolean(orgId),
  });

  const approvalsQuery = useQuery({
    queryKey: ['approvals-calendar', orgId],
    queryFn: () =>
      approvalsApi.list(orgId!, {
        status: 'approved',
        limit: 200,
        sort: 'updated_desc',
      }),
    enabled: Boolean(orgId),
  });

  const approvedItems = useMemo(
    () => (approvalsQuery.data ?? []).filter((a) => a.status === 'approved'),
    [approvalsQuery.data]
  );

  const { eventsByDate, unscheduledEvents } = useMemo(() => {
    const map = new Map<string, ApprovalListItem[]>();
    const unscheduled: ApprovalListItem[] = [];

    for (const item of approvedItems) {
      const keys = parseEventDateKeys(item.event_date);
      if (keys.length === 0) {
        unscheduled.push(item);
        continue;
      }
      for (const key of keys) {
        const list = map.get(key) ?? [];
        list.push(item);
        map.set(key, list);
      }
    }

    return { eventsByDate: map, unscheduledEvents: unscheduled };
  }, [approvedItems]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ day: number; key: string; inMonth: boolean }> = [];
    for (let i = firstDay - 1; i >= 0; i -= 1) {
      const d = new Date(viewYear, viewMonth - 1, daysInPrev - i);
      cells.push({ day: d.getDate(), key: toDateKey(d), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({ day, key: toDateKey(d), inMonth: true });
    }
    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day += 1) {
      const d = new Date(viewYear, viewMonth + 1, day);
      cells.push({ day, key: toDateKey(d), inMonth: false });
    }
    return cells;
  }, [viewMonth, viewYear]);

  const selectedEvents = eventsByDate.get(selectedKey) ?? [];
  const selectedDateLabel = useMemo(() => {
    return fromDateKey(selectedKey).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedKey]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedKey(todayKey);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]} edges={['top']}>
      <View style={[styles.topBar, { borderBottomColor: theme.border, backgroundColor: theme.surface }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.topTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            Shared Calendar
          </Text>
          {orgQuery.data ? (
            <Text style={[styles.topSub, { color: theme.textSecondary }]} numberOfLines={1}>
              {orgQuery.data.name}
            </Text>
          ) : null}
        </View>
        <View style={[styles.countPill, { backgroundColor: theme.successBg }]}>
          <Text style={[styles.countText, { color: theme.success }]}>
            {approvedItems.length}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={approvalsQuery.isRefetching}
            onRefresh={() => void approvalsQuery.refetch()}
            tintColor={theme.brand}
          />
        }
      >
        {approvalsQuery.isLoading ? (
          <LoadingSkeleton count={3} />
        ) : approvalsQuery.error ? (
          <ErrorState
            message={approvalsQuery.error.message}
            onRetry={() => void approvalsQuery.refetch()}
          />
        ) : (
          <>
            {/* Calendar Card */}
            <View
              style={[
                styles.calendarCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.monthHeader}>
                <Text style={[styles.monthTitle, { color: theme.textPrimary }]}>
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </Text>
                <View style={styles.monthControls}>
                  <Pressable
                    onPress={goPrevMonth}
                    style={[styles.navIconBtn, { borderColor: theme.border, backgroundColor: theme.surfaceSubtle }]}
                  >
                    <Ionicons name="chevron-back" size={16} color={theme.textPrimary} />
                  </Pressable>
                  <Pressable
                    onPress={goToday}
                    style={[styles.todayBtn, { borderColor: theme.border, backgroundColor: theme.surfaceSubtle }]}
                  >
                    <Text style={[styles.todayText, { color: theme.textPrimary }]}>Today</Text>
                  </Pressable>
                  <Pressable
                    onPress={goNextMonth}
                    style={[styles.navIconBtn, { borderColor: theme.border, backgroundColor: theme.surfaceSubtle }]}
                  >
                    <Ionicons name="chevron-forward" size={16} color={theme.textPrimary} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.weekdayRow}>
                {WEEKDAYS.map((w) => (
                  <Text key={w} style={[styles.weekdayText, { color: theme.textMuted }]}>
                    {w}
                  </Text>
                ))}
              </View>

              <View style={styles.grid}>
                {calendarCells.map((cell) => {
                  const dayEvents = eventsByDate.get(cell.key) ?? [];
                  const isToday = cell.key === todayKey;
                  const isSelected = cell.key === selectedKey;

                  return (
                    <Pressable
                      key={cell.key}
                      onPress={() => setSelectedKey(cell.key)}
                      style={[
                        styles.dayCell,
                        isSelected && {
                          backgroundColor: theme.brandSoft,
                          borderColor: theme.brand,
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.dayNumWrap,
                          isToday && { backgroundColor: theme.brand },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayNum,
                            {
                              color: isToday
                                ? '#FFFFFF'
                                : cell.inMonth
                                ? theme.textPrimary
                                : theme.textMuted,
                            },
                          ]}
                        >
                          {cell.day}
                        </Text>
                      </View>
                      {dayEvents.length > 0 && (
                        <View style={styles.dotRow}>
                          <View style={[styles.eventDot, { backgroundColor: theme.success }]} />
                          {dayEvents.length > 1 && (
                            <Text style={[styles.dotCount, { color: theme.success }]}>
                              {dayEvents.length}
                            </Text>
                          )}
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Selected Day Events */}
            <View style={{ gap: spacing[2] }}>
              <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                {selectedDateLabel}
              </Text>

              {selectedEvents.length === 0 ? (
                <View
                  style={[
                    styles.emptyCard,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                    No approved events scheduled for this date.
                  </Text>
                </View>
              ) : (
                selectedEvents.map((ev) => (
                  <Pressable
                    key={ev.id}
                    onPress={() => router.push(`/(app)/approvals/${ev.id}`)}
                    style={[
                      styles.eventCard,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.eventTop}>
                      <Text style={[styles.reqCode, { color: theme.brand }]}>
                        {ev.request_code}
                      </Text>
                      <View style={[styles.approvedBadge, { backgroundColor: theme.successBg }]}>
                        <Text style={[styles.approvedBadgeText, { color: theme.success }]}>
                          Approved
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>
                      {ev.title}
                    </Text>
                    <Text style={[styles.eventMeta, { color: theme.textSecondary }]}>
                      {ev.venue} · {ev.category_name || ev.event_type}
                    </Text>
                    <View style={styles.eventLinkRow}>
                      <Text style={[styles.eventMeta, { color: theme.textMuted }]}>
                        Owner: {ev.owner_name}
                      </Text>
                      <Text style={[styles.openLink, { color: theme.brand }]}>
                        View Approval →
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </View>

            {unscheduledEvents.length > 0 && (
              <View style={{ gap: spacing[2] }}>
                <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                  Approved Without Exact Date
                </Text>
                {unscheduledEvents.map((ev) => (
                  <Pressable
                    key={ev.id}
                    onPress={() => router.push(`/(app)/approvals/${ev.id}`)}
                    style={[
                      styles.eventCard,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>
                      {ev.title}
                    </Text>
                    <Text style={[styles.eventMeta, { color: theme.textSecondary }]}>
                      {ev.event_date || 'TBD'} · {ev.request_code}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 17, fontWeight: '700' },
  topSub: { fontSize: 12 },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countText: { fontSize: 12, fontWeight: '700' },
  container: { padding: spacing[4], gap: spacing[4], paddingBottom: spacing[8] },
  calendarCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing[3],
    gap: spacing[2],
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[1],
  },
  monthTitle: { fontSize: 16, fontWeight: '700' },
  monthControls: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  navIconBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBtn: {
    height: 32,
    paddingHorizontal: spacing[2],
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayText: { fontSize: 12, fontWeight: '600' },
  weekdayRow: { flexDirection: 'row' },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    paddingVertical: 4,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    gap: 2,
  },
  dayNumWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: { fontSize: 13, fontWeight: '600' },
  dotRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  eventDot: { width: 6, height: 6, borderRadius: 3 },
  dotCount: { fontSize: 10, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  emptyCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing[4],
    alignItems: 'center',
  },
  emptyText: { fontSize: 13 },
  eventCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing[3],
    gap: 4,
  },
  eventTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reqCode: { fontSize: 11, fontWeight: '700' },
  approvedBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  approvedBadgeText: { fontSize: 11, fontWeight: '600' },
  eventTitle: { fontSize: 15, fontWeight: '700' },
  eventMeta: { fontSize: 12 },
  eventLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  openLink: { fontSize: 12, fontWeight: '700' },
});
