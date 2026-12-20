import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { approvalsApi } from '../api/approvals';
import { ApiError } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { radius, spacing, type ThemeColors } from '../theme/tokens';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { VerificationChallenge } from '../types/models';
import { verifyDeviceIdentity } from '../utils/biometricAuth';

export function VerificationBanner({ approvalId }: { approvalId?: string }) {
  const { styles, colors } = useThemedStyles(createStyles);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isForeground, setIsForeground] = useState(
    () => AppState.currentState === 'active'
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const active = nextState === 'active';
      setIsForeground(active);
      if (active && isAuthenticated) {
        void queryClient.invalidateQueries({
          queryKey: ['my-verification-challenges'],
        });
      }
    });
    return () => sub.remove();
  }, [isAuthenticated, queryClient]);

  const { data: challenges } = useQuery({
    queryKey: ['my-verification-challenges'],
    queryFn: approvalsApi.listMyVerificationChallenges,
    enabled: isAuthenticated && isForeground,
    refetchInterval: (query) => {
      if (!isForeground) return false;
      const pending = query.state.data ?? [];
      // Heavy polling (4s) only when active pending challenges exist; light polling (30s) otherwise
      return pending.length > 0 ? 4000 : 30_000;
    },
  });

  const completeMutation = useMutation({
    mutationFn: async (ch: VerificationChallenge) => {
      const actionLabel =
        ch.decision === 'approved'
          ? 'Approve'
          : ch.decision === 'changes_requested'
            ? 'Request Changes on'
            : 'Reject';
      const auth = await verifyDeviceIdentity(
        `Verify to ${actionLabel} ${ch.request_code}`
      );
      if (!auth.verified) {
        throw new Error(auth.error || 'Device verification cancelled.');
      }
      return approvalsApi.completeVerificationChallenge(
        ch.id,
        auth.method || 'biometric_or_passcode'
      );
    },
    onSuccess: async (res) => {
      setBusyId(null);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ['my-verification-challenges'] });
      queryClient.invalidateQueries({ queryKey: ['approval', res.approval_id] });
      queryClient.invalidateQueries({ queryKey: ['approvals', res.organization_id] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      Alert.alert(
        'Verified & Completed',
        `${res.request_code} decision has been recorded.`
      );
    },
    onError: (err) => {
      setBusyId(null);
      Alert.alert(
        'Verification Incomplete',
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Could not complete verification.'
      );
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => approvalsApi.cancelVerificationChallenge(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-verification-challenges'] });
    },
  });

  const visible = (challenges ?? []).filter(
    (c) => c.status === 'pending' && (!approvalId || c.approval_id === approvalId)
  );

  if (visible.length === 0) return null;

  return (
    <View style={styles.wrap}>
      {visible.map((ch) => {
        const actionLabel =
          ch.decision === 'approved'
            ? 'Approve'
            : ch.decision === 'changes_requested'
              ? 'Request Changes'
              : 'Reject';
        const isBusy = busyId === ch.id && completeMutation.isPending;

        return (
          <View key={ch.id} style={styles.card}>
            <View style={styles.topRow}>
              <Ionicons name="shield-checkmark" size={18} color={colors.brand} />
              <Text style={styles.heading}>Web Verification Requested</Text>
            </View>
            <Text style={styles.body}>
              Verify with biometrics or device PIN to{' '}
              <Text style={styles.bold}>{actionLabel}</Text> {ch.request_code} (
              {ch.approval_title}).
            </Text>
            <View style={styles.actions}>
              <Pressable
                style={styles.cancelBtn}
                disabled={isBusy}
                onPress={() => cancelMutation.mutate(ch.id)}
              >
                <Text style={styles.cancelText}>Dismiss</Text>
              </Pressable>
              <Pressable
                style={styles.verifyBtn}
                disabled={isBusy}
                onPress={() => {
                  setBusyId(ch.id);
                  completeMutation.mutate(ch);
                }}
              >
                {isBusy ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.verifyText}>Verify & {actionLabel}</Text>
                )}
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap: { gap: spacing.sm },
  card: {
    backgroundColor: colors.brandSoft,
    borderWidth: 1,
    borderColor: colors.brand,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heading: { fontSize: 14, fontWeight: '700', color: colors.brandStrong },
  body: { fontSize: 13, color: colors.ink, lineHeight: 18 },
  bold: { fontWeight: '700' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  cancelBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  cancelText: { fontSize: 13, fontWeight: '600', color: colors.inkSecondary },
  verifyBtn: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
