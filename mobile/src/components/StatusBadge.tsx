import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme/tokens';
import type { ApprovalStatus, RequirementStatus } from '../types/models';

const APPROVAL_BADGE_MAP: Record<
  ApprovalStatus,
  { label: string; bg: string; fg: string }
> = {
  draft: { label: 'Draft', bg: colors.surfaceSubtle, fg: colors.inkSecondary },
  submitted: { label: 'Submitted', bg: colors.infoSoft, fg: colors.info },
  under_review: { label: 'Under Review', bg: colors.brandSoft, fg: colors.brand },
  changes_requested: {
    label: 'Changes Requested',
    bg: colors.warningSoft,
    fg: colors.warning,
  },
  approved: { label: 'Approved', bg: colors.successSoft, fg: colors.success },
  rejected: { label: 'Rejected', bg: colors.dangerSoft, fg: colors.danger },
  cancelled: { label: 'Cancelled', bg: colors.surfaceSubtle, fg: colors.inkMuted },
};

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  const cfg = APPROVAL_BADGE_MAP[status] ?? APPROVAL_BADGE_MAP.draft;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.fg }]}>{cfg.label}</Text>
    </View>
  );
}

export const StatusBadge = ApprovalStatusBadge;

const REQ_BADGE_MAP: Record<
  RequirementStatus,
  { label: string; bg: string; fg: string }
> = {
  identified: { label: 'Identified', bg: colors.infoSoft, fg: colors.info },
  needs_confirmation: {
    label: 'Needs Confirmation',
    bg: colors.warningSoft,
    fg: colors.warning,
  },
  satisfied: { label: 'Satisfied', bg: colors.successSoft, fg: colors.success },
  blocked: { label: 'Blocked', bg: colors.dangerSoft, fg: colors.danger },
};

export function RequirementStatusBadge({ status }: { status: RequirementStatus }) {
  const cfg = REQ_BADGE_MAP[status] ?? REQ_BADGE_MAP.identified;
  return (
    <View style={[styles.reqBadge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.reqText, { color: cfg.fg }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  reqBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  reqText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
