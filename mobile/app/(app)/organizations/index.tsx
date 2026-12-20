import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../src/api/approvals';
import { organizationsApi } from '../../../src/api/organizations';
import { InvitationsButton } from '../../../src/components/InvitationsModal';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../../../src/components/ScreenState';
import { useAuthStore } from '../../../src/store/authStore';
import { radius, spacing, type ThemeColors } from '../../../src/theme/tokens';
import { useThemedStyles } from '../../../src/theme/useThemedStyles';

export default function OrganizationsHubScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeOrgId, setActiveOrgId } = useAuthStore();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [orgType, setOrgType] = useState('Student Club');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const {
    data: orgs,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['organizations'],
    queryFn: organizationsApi.list,
  });

  const { data: invitations, refetch: refetchInvites } = useQuery({
    queryKey: ['my-invitations'],
    queryFn: organizationsApi.listMyInvitations,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      organizationsApi.create({
        name: name.trim(),
        org_type: orgType,
        description: description.trim(),
      }),
    onSuccess: async (created) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ['organizations'] });
      setActiveOrgId(created.id);
      setCreateOpen(false);
      setName('');
      setDescription('');
      router.push(`/(app)/organizations/${created.id}`);
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : 'Unable to create organization.'
      );
    },
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'accept' | 'reject' }) =>
      organizationsApi.respondToInvitation(id, action),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
      await queryClient.invalidateQueries({ queryKey: ['organizations'] });
    },
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
              void refetchInvites();
            }}
            tintColor={colors.brand}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Organization Hub</Text>
            <Text style={styles.subtitle}>
              Switch active workspace or respond to invitations
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <InvitationsButton />
            <Pressable
              style={styles.addBtn}
              onPress={() => {
                setFormError(null);
                setCreateOpen(true);
              }}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.addBtnText}>New</Text>
            </Pressable>
          </View>
        </View>

        {/* Pending In-App Invitations */}
        {invitations && invitations.length > 0 && (
          <View style={styles.invitesBox}>
            <Text style={styles.invitesHeading}>
              Pending Invitations ({invitations.length})
            </Text>
            {invitations.map((inv) => (
              <View key={inv.id} style={styles.inviteCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inviteOrg}>
                    {inv.organization_name || 'Organization'}
                  </Text>
                  <Text style={styles.inviteMeta}>
                    Role: {inv.role} · {inv.access_category}
                  </Text>
                </View>
                <View style={styles.inviteActions}>
                  <Pressable
                    style={styles.rejectBtn}
                    onPress={() =>
                      respondMutation.mutate({ id: inv.id, action: 'reject' })
                    }
                  >
                    <Text style={styles.rejectText}>Reject</Text>
                  </Pressable>
                  <Pressable
                    style={styles.acceptBtn}
                    onPress={() =>
                      respondMutation.mutate({ id: inv.id, action: 'accept' })
                    }
                  >
                    <Text style={styles.acceptText}>Accept</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {isLoading ? (
          <LoadingSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        ) : !orgs || orgs.length === 0 ? (
          <EmptyState
            icon="business-outline"
            title="No Organizations"
            description="Create an organization workspace to manage approvals."
            actionLabel="Create Organization"
            onAction={() => setCreateOpen(true)}
          />
        ) : (
          <View style={{ gap: spacing.md }}>
            {orgs.map((org) => {
              const isActive = org.id === activeOrgId;
              return (
                <Pressable
                  key={org.id}
                  style={[styles.orgCard, isActive && styles.orgCardActive]}
                  onPress={() => {
                    setActiveOrgId(org.id);
                    void queryClient.prefetchQuery({
                      queryKey: ['organization', org.id],
                      queryFn: () => organizationsApi.get(org.id),
                    });
                    void queryClient.prefetchQuery({
                      queryKey: ['approvals', org.id],
                      queryFn: () => approvalsApi.list(org.id),
                    });
                    router.push(`/(app)/organizations/${org.id}`);
                  }}
                >
                  <View style={styles.orgTop}>
                    <View style={styles.codePill}>
                      <Text style={styles.codeText}>{org.short_code}</Text>
                    </View>
                    <Text style={styles.roleTag}>{org.current_user_role}</Text>
                  </View>
                  <Text style={styles.orgTitle}>{org.name}</Text>
                  <Text style={styles.orgInst}>
                    {org.org_type} · {org.institution}
                  </Text>
                  <View style={styles.orgFooter}>
                    <Text style={styles.memberCount}>
                      {org.member_count} members
                    </Text>
                    <Text style={styles.openText}>
                      {isActive ? 'Active · Open →' : 'Switch & Open →'}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={createOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create Organization</Text>
            {formError && <Text style={styles.formErr}>{formError}</Text>}
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Organization name"
              placeholderTextColor={colors.inkMuted}
            />
            <TextInput
              style={styles.input}
              value={orgType}
              onChangeText={setOrgType}
              placeholder="Type (e.g., Student Club, Department)"
              placeholderTextColor={colors.inkMuted}
            />
            <TextInput
              style={[styles.input, { height: 76, textAlignVertical: 'top', paddingTop: 10 }]}
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="Description"
              placeholderTextColor={colors.inkMuted}
            />
            <View style={styles.modalBtns}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setCreateOpen(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.saveBtn}
                onPress={() => {
                  if (name.trim().length < 2) {
                    setFormError('Organization name must be at least 2 characters.');
                    return;
                  }
                  createMutation.mutate();
                }}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>Create</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  container: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 12, color: colors.inkSecondary, marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  addBtnText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  invitesBox: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  invitesHeading: { fontSize: 13, fontWeight: '700', color: colors.brand },
  inviteCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inviteOrg: { fontSize: 13, fontWeight: '600', color: colors.ink },
  inviteMeta: { fontSize: 11, color: colors.inkSecondary },
  inviteActions: { flexDirection: 'row', gap: 6 },
  rejectBtn: {
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  rejectText: { fontSize: 11, fontWeight: '600', color: colors.danger },
  acceptBtn: {
    backgroundColor: colors.brand,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  acceptText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  orgCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 6,
  },
  orgCardActive: {
    borderColor: colors.brand,
  },
  orgTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  codePill: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  codeText: { fontSize: 11, fontWeight: '700', color: colors.brand },
  roleTag: { fontSize: 11, fontWeight: '600', color: colors.inkSecondary },
  orgTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, marginTop: 4 },
  orgInst: { fontSize: 12, color: colors.inkMuted },
  orgFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  memberCount: { fontSize: 12, color: colors.inkSecondary },
  openText: { fontSize: 12, fontWeight: '600', color: colors.brand },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23,33,43,0.45)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
  formErr: { fontSize: 12, color: colors.danger },
  input: {
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.ink,
  },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  cancelBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  cancelText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  saveBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
  },
  saveText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
});
