import React, { useState } from 'react';
import { LayoutAnimation, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, UIManager, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../store/themeStore';
import { radius, spacing } from '../theme/tokens';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface CustomDatePickerProps {
  value: string;
  onChange: (formattedDate: string) => void;
  placeholder?: string;
}

const MONTHS = [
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

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function formatDisplayDate(d: Date): string {
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function tryParseDate(str: string): Date | null {
  if (!str) return null;
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function CustomDatePicker({
  value,
  onChange,
  placeholder = 'Select event date',
}: CustomDatePickerProps) {
  const theme = useThemeStore((s) => s.colors);
  const [open, setOpen] = useState(false);
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const initial = tryParseDate(value) ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const selectedDate = tryParseDate(value);
  const today = new Date();

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOfMonth }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const prevMonth = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <>
      <Pressable
        style={[
          styles.trigger,
          {
            borderColor: theme.borderStrong,
            backgroundColor: theme.surface,
          },
        ]}
        onPress={() => setOpen(true)}
      >
        <Text
          style={{
            fontSize: 14,
            color: value ? theme.ink : theme.inkMuted,
            flex: 1,
          }}
        >
          {value || placeholder}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={theme.brand} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <Animated.View
            entering={ZoomIn.duration(180)}
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.header}>
              <Pressable
                onPress={prevMonth}
                style={[styles.navBtn, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
              >
                <Ionicons name="chevron-back" size={16} color={theme.ink} />
              </Pressable>
              <Pressable
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setYearPickerOpen((v) => !v);
                }}
              >
                <Text style={[styles.monthTitle, { color: theme.ink }]}>
                  {MONTHS[viewMonth]} {viewYear} ▾
                </Text>
              </Pressable>
              <Pressable
                onPress={nextMonth}
                style={[styles.navBtn, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
              >
                <Ionicons name="chevron-forward" size={16} color={theme.ink} />
              </Pressable>
            </View>

            {yearPickerOpen ? (
              <ScrollView style={{ maxHeight: 220 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', paddingVertical: 6 }}>
                {Array.from({ length: today.getFullYear() + 2 - 1930 + 1 }, (_, i) => today.getFullYear() + 2 - i).map((yr) => (
                  <Pressable
                    key={yr}
                    onPress={() => {
                      setViewYear(yr);
                      setYearPickerOpen(false);
                    }}
                    style={[
                      styles.yearChip,
                      {
                        borderColor: yr === viewYear ? theme.brand : theme.border,
                        backgroundColor: yr === viewYear ? theme.brandSoft : theme.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: yr === viewYear ? '700' : '500',
                        color: yr === viewYear ? theme.brand : theme.ink,
                      }}
                    >
                      {yr}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <>
            <View style={styles.weekRow}>
              {WEEKDAYS.map((wd) => (
                <Text key={wd} style={[styles.weekLabel, { color: theme.inkMuted }]}>
                  {wd}
                </Text>
              ))}
            </View>

            <Animated.View
              key={`${viewYear}-${viewMonth}`}
              entering={FadeIn.duration(160)}
              style={styles.grid}
            >
              {cells.map((day, idx) => {
                if (day === null) {
                  return <View key={`e-${idx}`} style={styles.dayCell} />;
                }
                const isSelected =
                  selectedDate !== null &&
                  selectedDate.getFullYear() === viewYear &&
                  selectedDate.getMonth() === viewMonth &&
                  selectedDate.getDate() === day;
                const isToday =
                  today.getFullYear() === viewYear &&
                  today.getMonth() === viewMonth &&
                  today.getDate() === day;

                return (
                  <Pressable
                    key={day}
                    style={[
                      styles.dayCell,
                      isSelected && { backgroundColor: theme.brand },
                      !isSelected && isToday && { backgroundColor: theme.brandSoft },
                    ]}
                    onPress={() => {
                      onChange(formatDisplayDate(new Date(viewYear, viewMonth, day)));
                      setOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        { color: theme.ink },
                        isToday && !isSelected && { color: theme.brand, fontWeight: '700' },
                        isSelected && { color: '#FFFFFF', fontWeight: '700' },
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </Animated.View>
              </>
            )}

            <View style={[styles.footer, { borderTopColor: theme.border }]}>
              <Pressable
                onPress={() => {
                  const now = new Date();
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  onChange(formatDisplayDate(now));
                  setOpen(false);
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.brand }}>Today</Text>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: spacing.lg }}>
                <Pressable
                  onPress={() => {
                    onChange('');
                    setOpen(false);
                  }}
                >
                  <Text style={{ fontSize: 13, color: theme.inkMuted }}>Clear</Text>
                </Pressable>
                <Pressable onPress={() => setOpen(false)}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: theme.inkSecondary }}>
                    Close
                  </Text>
                </Pressable>
              </View>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 19, 26, 0.55)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { fontSize: 15, fontWeight: '700' },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.2857%',
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 13, fontWeight: '500' },
  yearChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  footer: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
