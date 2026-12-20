import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../../../../src/api/client';
import { organizationsApi } from '../../../../src/api/organizations';
import { EmptyState, ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { useAuthStore } from '../../../../src/store/authStore';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';

export default function OrganizationTeamScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { orgId } = useLocalSearchParams<{ orgId: string }>();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const [tab, setTab] = useState<'members' | 'invitations'>('members');
  const [search, setSearch] = useState('');

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('');
  const [accessCategory, setAccessCategory] = useState('member');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [saveAsCategory, setSaveAsCategory] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDesc, setCategoryDesc] = useState('');

  const orgQuery = useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => organizationsApi.get(orgId!),
    enabled: Boolean(orgId),
  });

  const membersQuery = useQuery({
    queryKey: ['org-members', orgId],
    queryFn: () => organizationsApi.listMembers(orgId!),
    enabled: Boolean(orgId),
  });

  const invitationsQuery = useQuery({
    queryKey: ['org-invitations', orgId],
    queryFn: () => organizationsApi.listInvitations(orgId!),
    enabled: Boolean(orgId),
  });

  const accessCatalogQuery = useQuery({
    queryKey: ['org-access-catalog', orgId],
    queryFn: () => organizationsApi.getAccessCatalog(orgId!),
    enabled: Boolean(orgId),
  });

  const canInvite =
    orgQuery.data?.current_user_permissions?.includes('team:write') ?? false;
  const canRemove =
    orgQuery.data?.current_user_permissions?.includes('team:write') ?? false;

  const parseEmails = (raw: string) =>
    Array.from(
      new Set(
        raw
          .split(/[\s,;]+/)
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean)
      )
    );

  const inviteMutation = useMutation({
    mutationFn: async () => {
      const emails = parseEmails(email);
      const invalid = emails.filter((em) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em));
      if (emails.length === 0 || invalid.length > 0) {
        throw new Error(
          invalid.length > 0
            ? `Invalid email(s): ${invalid.join(', ')}`
            : 'Enter at least one valid email address.'
        );
      }
      const common = {
        role: role.trim(),
        department: department.trim() || 'General',
        access_category: accessCategory,
        permissions: accessCategory === 'advanced' ? selectedPerms : undefined,
        save_as_category: accessCategory === 'advanced' ? saveAsCategory : false,
        category_name:
          accessCategory === 'advanced' && saveAsCategory ? categoryName.trim() : undefined,
        category_description:
          accessCategory === 'advanced' && saveAsCategory ? categoryDesc.trim() : undefined,
      };
      if (emails.length === 1) {
        return organizationsApi.invite(orgId!, { email: emails[0], ...common });
      }
      return organizationsApi.inviteBulk(orgId!, { emails, ...common });
    },
    onSuccess: async (_res) => {
      const count = parseEmails(email).length;
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setInviteOpen(false);
      setEmail('');
      setRole('');
      setDepartment('');
      setAccessCategory('member');
      setSelectedPerms([]);
      setSaveAsCategory(false);
      setCategoryName('');
      setCategoryDesc('');
      queryClient.invalidateQueries({ queryKey: ['org-invitations', orgId] });
      queryClient.invalidateQueries({ queryKey: ['org-access-catalog', orgId] });
      setTab('invitations');
      Alert.alert(
        count > 1 ? `${count} Invitations Sent` : 'Invitation Sent',
        'Invited users can accept directly from their Invites menu.'
      );
    },
    onError: (err) => {
      Alert.alert(
        'Invitation failed',
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to send invitation.'
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: (memberId: string) => organizationsApi.removeMember(orgId!, memberId),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ['org-members', orgId] });
      queryClient.invalidateQueries({ queryKey: ['organization', orgId] });
    },
    onError: (err) => {
      Alert.alert(
        'Remove failed',
        err instanceof ApiError ? err.message : 'Unable to remove member.'
      );
    },
  });

  if (membersQuery.isLoading) return <LoadingState label="Loading team members..." />;
  if (membersQuery.isError) {
    return (
      <ErrorState
        message={
          membersQuery.error instanceof ApiError
            ? membersQuery.error.message
            : 'Unable to load organization team.'
        }
        onRetry={() => membersQuery.refetch()}
      />
    );
  }

  const filteredMembers = (membersQuery.data ?? []).filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      m.full_name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      m.department.toLowerCase().includes(q)
    );
  });

  const invitations = invitationsQuery.data ?? [];
  const categories = accessCatalogQuery.data?.categories ?? [];
  const catalog = accessCatalogQuery.data?.catalog ?? [];

  const togglePerm = (key: string) => {
    setSelectedPerms((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Organization Team' }} />

      <View style={styles.topBar}>
        <View style={styles.tabRow}>
          <Pressable
            style={[styles.tabBtn, tab === 'members' && styles.tabBtnActive]}
            onPress={() => setTab('members')}
          >
            <Text style={[styles.tabText, tab === 'members' && styles.tabTextActive]}>
              Members ({membersQuery.data?.length ?? 0})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, tab === 'invitations' && styles.tabBtnActive]}
            onPress={() => setTab('invitations')}
          >
            <Text style={[styles.tabText, tab === 'invitations' && styles.tabTextActive]}>
              Invitations ({invitations.length})
            </Text>
          </Pressable>
        </View>

        {canInvite && (
          <Pressable style={styles.inviteBtn} onPress={() => setInviteOpen(true)}>
            <Text style={styles.inviteBtnText}>+ Invite</Text>
          </Pressable>
        )}
      </View>

      {tab === 'members' && (
        <View style={styles.searchBar}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search members by name, role, or department..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={membersQuery.isRefetching || invitationsQuery.isRefetching}
            onRefresh={() => {
              void membersQuery.refetch();
              void invitationsQuery.refetch();
            }}
          />
        }
      >
        {tab === 'members' ? (
          filteredMembers.length === 0 ? (
            <EmptyState
              title="No matching members"
              description="Try adjusting your search query."
            />
          ) : (
            filteredMembers.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.name}>{item.full_name}</Text>
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleText}>{item.role}</Text>
                  </View>
                </View>
                <Text style={styles.email}>{item.email}</Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.meta}>
                    {item.department || 'No department'} · {item.access_category} · {item.status}
                  </Text>
                  {canRemove && item.user_id !== currentUser?.id && (
                    <Pressable
                      onPress={() =>
                        Alert.alert(
                          'Remove Member',
                          `Remove ${item.full_name} from this organization?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Remove',
                              style: 'destructive',
                              onPress: () => removeMutation.mutate(item.id),
                            },
                          ]
                        )
                      }
                    >
                      <Text style={styles.removeText}>Remove</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))
          )
        ) : invitations.length === 0 ? (
          <EmptyState
            title="No invitations sent"
            description="Invite team members so they can accept directly inside the app."
          />
        ) : (
          invitations.map((inv) => (
            <View key={inv.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{inv.email}</Text>
                <View
                  style={[
                    styles.statusPill,
                    inv.status === 'accepted'
                      ? styles.statusAccepted
                      : inv.status === 'rejected'
                        ? styles.statusRejected
                        : styles.statusPending,
                  ]}
                >
                  <Text style={styles.statusPillText}>{inv.status}</Text>
                </View>
              </View>
              <Text style={styles.meta}>
                Role: {inv.role} · {inv.department} · Access: {inv.access_category}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      {/* Invite Member Modal */}
      <Modal
        visible={inviteOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setInviteOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Invite Team Member</Text>
            <ScrollView style={{ maxHeight: 440 }} contentContainerStyle={{ gap: spacing[2] }}>
              <Text style={styles.inputLabel}>
                Email(s) — comma, space, or new line separated
                {parseEmails(email).length > 1 ? ` (${parseEmails(email).length})` : ''}
              </Text>
              <TextInput
                style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
                multiline
                placeholder="alice@institute.edu, bob@institute.edu"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />

              <Text style={styles.inputLabel}>Role Title</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Faculty Coordinator, Treasurer"
                placeholderTextColor={colors.textMuted}
                value={role}
                onChangeText={setRole}
              />

              <Text style={styles.inputLabel}>Department</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Computer Science"
                placeholderTextColor={colors.textMuted}
                value={department}
                onChangeText={setDepartment}
              />

              <Text style={styles.inputLabel}>Access Category</Text>
              <View style={styles.chipWrap}>
                {categories.map((cat) => (
                  <Pressable
                    key={cat.name}
                    style={[
                      styles.chip,
                      accessCategory === cat.name && styles.chipActive,
                    ]}
                    onPress={() => setAccessCategory(cat.name)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        accessCategory === cat.name && styles.chipTextActive,
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                ))}
                <Pressable
                  style={[
                    styles.chip,
                    accessCategory === 'advanced' && styles.chipActive,
                  ]}
                  onPress={() => setAccessCategory('advanced')}
                >
                  <Text
                    style={[
                      styles.chipText,
                      accessCategory === 'advanced' && styles.chipTextActive,
                    ]}
                  >
                    advanced
                  </Text>
                </Pressable>
              </View>

              {accessCategory === 'advanced' && (
                <View style={styles.advBox}>
                  <Text style={styles.advHeading}>Fine-Grained Permissions</Text>
                  {catalog.map((perm) => {
                    const checked = selectedPerms.includes(perm.key);
                    return (
                      <Pressable
                        key={perm.key}
                        style={styles.permRow}
                        onPress={() => togglePerm(perm.key)}
                      >
                        <Text style={styles.permLabel}>
                          {perm.label} ({perm.mode})
                        </Text>
                        <Switch value={checked} onValueChange={() => togglePerm(perm.key)} />
                      </Pressable>
                    );
                  })}

                  <View style={styles.permRow}>
                    <Text style={styles.permLabel}>Save as predefined access category</Text>
                    <Switch value={saveAsCategory} onValueChange={setSaveAsCategory} />
                  </View>

                  {saveAsCategory && (
                    <>
                      <TextInput
                        style={styles.input}
                        placeholder="Category Name"
                        placeholderTextColor={colors.textMuted}
                        value={categoryName}
                        onChangeText={setCategoryName}
                      />
                      <TextInput
                        style={styles.input}
                        placeholder="Category Description (optional)"
                        placeholderTextColor={colors.textMuted}
                        value={categoryDesc}
                        onChangeText={setCategoryDesc}
                      />
                    </>
                  )}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setInviteOpen(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.saveBtn,
                  (!email.trim() || !role.trim()) && { opacity: 0.5 },
                ]}
                disabled={!email.trim() || !role.trim() || inviteMutation.isPending}
                onPress={() => inviteMutation.mutate()}
              >
                {inviteMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.saveText}>Send Invite</Text>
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[3],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing[2],
  },
  tabRow: { flexDirection: 'row', gap: spacing[2], flex: 1 },
  tabBtn: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
  },
  tabBtnActive: { backgroundColor: colors.brandSoft },
  tabText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  tabTextActive: { color: colors.brand },
  inviteBtn: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
  },
  inviteBtnText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  searchBar: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    backgroundColor: colors.surfaceSubtle,
    color: colors.textPrimary,
    fontSize: 14,
  },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: 4,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, flex: 1 },
  roleBadge: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  roleText: { fontSize: 11, fontWeight: '700', color: colors.brand },
  email: { fontSize: 13, color: colors.textSecondary },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 2, textTransform: 'capitalize', flex: 1 },
  removeText: { fontSize: 12, fontWeight: '700', color: colors.danger },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  statusPending: { backgroundColor: colors.warningBg },
  statusAccepted: { backgroundColor: colors.successBg },
  statusRejected: { backgroundColor: colors.dangerBg },
  statusPillText: { fontSize: 11, fontWeight: '700', color: colors.textPrimary, textTransform: 'capitalize' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(23, 33, 43, 0.5)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing[2] },
  inputLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceSubtle,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginVertical: 4 },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
  },
  chipActive: { backgroundColor: colors.brandSoft, borderColor: colors.brand },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'capitalize' },
  chipTextActive: { color: colors.brand },
  advBox: {
    marginTop: spacing[2],
    padding: spacing[3],
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing[2],
  },
  advHeading: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  permLabel: { fontSize: 12, color: colors.textSecondary, flex: 1 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing[2], marginTop: spacing[3] },
  cancelBtn: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
  },
  cancelText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  saveBtn: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.brand,
  },
  saveText: { fontSize: 14, fontWeight: '600', color: colors.white },
});
