import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { Easing, FadeIn, LinearTransition } from 'react-native-reanimated';
import { radius, spacing, type ThemeColors } from '../theme/tokens';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { WorkflowStep } from '../types/models';

const STEP_TRANSITION = LinearTransition.duration(220).easing(Easing.inOut(Easing.ease));

export function ApprovalStepper({ steps }: { steps: WorkflowStep[] }) {
  const { styles, colors } = useThemedStyles(createStyles);
  const completed = steps.filter((s) => s.status === 'approved').length;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Approval Process</Text>
        <Text style={styles.counter}>
          {completed} of {steps.length} completed
        </Text>
      </View>

      {steps.length === 0 ? (
        <Text style={styles.empty}>No workflow stages configured.</Text>
      ) : (
        <View style={styles.list}>
          {steps.map((step, idx) => {
            const isLast = idx === steps.length - 1;
            const isApproved = step.status === 'approved';
            const isCurrent = step.status === 'current';
            const isChanges = step.status === 'changes_requested';
            const isRejected = step.status === 'rejected';

            const dotBg = isApproved
              ? colors.success
              : isCurrent
                ? colors.brand
                : isChanges
                  ? colors.warning
                  : isRejected
                    ? colors.danger
                    : colors.surfaceSubtle;

            return (
              <Animated.View
                key={`${step.id}-${step.status}`}
                entering={FadeIn.duration(200)}
                layout={STEP_TRANSITION}
                style={styles.stepRow}
              >
                <View style={styles.rail}>
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor: dotBg,
                        borderColor:
                          step.status === 'pending'
                            ? colors.borderStrong
                            : dotBg,
                      },
                    ]}
                  >
                    {isApproved ? (
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    ) : isCurrent ? (
                      <Ionicons name="time" size={12} color="#FFFFFF" />
                    ) : isChanges ? (
                      <Ionicons name="alert" size={12} color="#FFFFFF" />
                    ) : isRejected ? (
                      <Ionicons name="close" size={12} color="#FFFFFF" />
                    ) : (
                      <Text style={styles.dotNum}>{step.step_order}</Text>
                    )}
                  </View>
                  {!isLast && (
                    <View
                      style={[
                        styles.line,
                        {
                          backgroundColor: isApproved
                            ? colors.success
                            : colors.border,
                        },
                      ]}
                    />
                  )}
                </View>

                <View style={styles.body}>
                  <View style={styles.roleRow}>
                    <Text
                      style={[
                        styles.role,
                        isCurrent && { color: colors.brand },
                        isRejected && { color: colors.danger },
                        isChanges && { color: colors.warning },
                      ]}
                    >
                      {step.reviewer_role}
                    </Text>
                    {step.is_parallel && (
                      <Text style={styles.parallelTag}>Parallel</Text>
                    )}
                  </View>
                  <Text style={styles.reviewer}>
                    {step.reviewer_name} · {step.department}
                  </Text>
                  {step.decided_at && (
                    <Text style={styles.time}>
                      {new Date(step.decided_at).toLocaleString()}
                    </Text>
                  )}
                  {step.comment ? (
                    <View style={styles.commentBox}>
                      <Text style={styles.commentText}>{step.comment}</Text>
                    </View>
                  ) : null}
                </View>
              </Animated.View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  counter: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand,
  },
  empty: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  list: {
    gap: 2,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  rail: {
    alignItems: 'center',
    width: 24,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotNum: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  line: {
    width: 2,
    flex: 1,
    minHeight: 18,
    marginVertical: 2,
  },
  body: {
    flex: 1,
    paddingBottom: spacing.md,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  role: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  parallelTag: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.info,
    backgroundColor: colors.infoSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  reviewer: {
    fontSize: 12,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  time: {
    fontSize: 11,
    color: colors.inkMuted,
    marginTop: 2,
  },
  commentBox: {
    marginTop: spacing.xs + 2,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  commentText: {
    fontSize: 12,
    color: colors.inkSecondary,
    lineHeight: 16,
  },
});
