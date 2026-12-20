import React, { useState } from 'react';
import { ActivityIndicator, Alert, LayoutAnimation, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, UIManager, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { ApiError } from '../api/client';
import { organizationsApi } from '../api/organizations';
import { useAuthStore } from '../store/authStore';
import { radius, spacing, type ThemeColors } from '../theme/tokens';
import { useThemedStyles } from '../theme/useThemedStyles';

export function InvitationsButton() {
  const { styles, colors } = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const setActiveOrgId = useAuthStore((s) => s.setActiveOrgId);

  const { data: invitations, isLoading, refetch } = useQuery({
    queryKey: ['my-invitations'],
    queryFn: organizationsApi.listMyInvitations,
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'accept' | 'reject' }) =>
      organizationsApi.respondToInvitation(id, action),
    onSuccess: async (res, vars) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
      await queryClient.invalidateQueries({ queryKey: ['organizations'] });
      if (vars.action === 'accept' && res.organization?.id) {
        setActiveOrgId(res.organization.id);
        Alert.alert('Joined Organization', `You joined ${res.organization.name}.`);
      }
    },
    onError: (err) => {
      Alert.alert(
        'Invitation error',
        err instanceof ApiError ? err.message : 'Unable to respond to invitation.'
      );
    },
  });

  const pending = (invitations ?? []).filter((i) => i.status === 'pending');

  return (
    <>
      <Pressable
        style={styles.triggerBtn}
        onPress={() => {
          void refetch();
          setOpen(true);
        }}
        accessibilityLabel="Invitations"
      >
        <Ionicons name="mail-outline" size={16} color={colors.ink} />
        <Text style={styles.triggerText}>Invites</Text>
        {pending.length > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{pending.length}</Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <Animated.View entering={SlideInDown.duration(240)} style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Organization Invitations</Text>
              <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={colors.ink} />
              </Pressable>
            </View>

            {isLoading ? (
              <ActivityIndicator color={colors.brand} style={{ marginVertical: 24 }} />
            ) : pending.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="mail-open-outline" size={28} color={colors.inkMuted} />
                <Text style={styles.emptyTitle}>No pending invitations</Text>
                <Text style={styles.emptySub}>
                  When an organization admin invites your email, it will appear here.
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: spacing.md }}>
                {pending.map((inv, idx) => (
                  <Animated.View
                    key={inv.id}
                    entering={FadeIn.delay(idx * 40).duration(180)}
                    style={styles.invCard}
                  >
                    <View style={styles.invTop}>
                      <Text style={styles.orgName}>
                        {inv.organization_name || 'Organization'}
                        {inv.organization_short_code ? ` (${inv.organization_short_code})` : ''}
                      </Text>
                      <Text style={styles.rolePill}>{inv.role}</Text>
                    </View>
                    <Text style={styles.meta}>
                      {inv.department || 'General'} · Access: {inv.access_category}
                    </Text>
                    {inv.invited_by_name && (
                      <Text style={styles.meta}>Invited by {inv.invited_by_name}</Text>
                    )}
                    <View style={styles.actions}>
                      <Pressable
                        style={styles.rejectBtn}
                        disabled={respondMutation.isPending}
                        onPress={() => respondMutation.mutate({ id: inv.id, action: 'reject' })}
                      >
                        <Text style={styles.rejectText}>Reject</Text>
                      </Pressable>
                      <Pressable
                        style={styles.acceptBtn}
                        disabled={respondMutation.isPending}
                        onPress={() => respondMutation.mutate({ id: inv.id, action: 'accept' })}
                      >
                        <Text style={styles.acceptText}>Accept & Join</Text>
                      </Pressable>
                    </View>
                  </Animated.View>
                ))}
              </ScrollView>
            )}
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  triggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    height: 38,
  },
  triggerText: { fontSize: 12, fontWeight: '600', color: colors.ink },
  badge: {
    backgroundColor: colors.brand,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 33, 43, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
  closeBtn: { padding: 4 },
  emptyWrap: { alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.xs },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  emptySub: { fontSize: 13, color: colors.inkSecondary, textAlign: 'center' },
  invCard: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  invTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  orgName: { fontSize: 15, fontWeight: '700', color: colors.ink, flex: 1 },
  rolePill: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand,
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  meta: { fontSize: 12, color: colors.inkSecondary },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  rejectBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  rejectText: { fontSize: 13, fontWeight: '600', color: colors.inkSecondary },
  acceptBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
  },
  acceptText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
