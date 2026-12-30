import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../../../../src/api/client';
import { organizationsApi } from '../../../../src/api/organizations';
import { ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { useAuthStore } from '../../../../src/store/authStore';
import { colors, radius, spacing } from '../../../../src/theme/tokens';

interface DraftLayer {
  layer_name: string;
  approver_user_id: string;
}

export default function OrganizationSettingsScreen() {
  const { orgId } = useLocalSearchParams<{ orgId: string }>();
  const queryClient = useQueryClient();
  const setActiveOrgId = useAuthStore((s) => s.setActiveOrgId);

  const orgQuery = useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => organizationsApi.get(orgId!),
    enabled: Boolean(orgId),
  });

  const settingsQuery = useQuery({
    queryKey: ['org-settings', orgId],
    queryFn: () => organizationsApi.getSettings(orgId!),
    enabled: Boolean(orgId),
  });

  const categoriesQuery = useQuery({
    queryKey: ['approval-categories', orgId],
    queryFn: () => organizationsApi.listApprovalCategories(orgId!),
    enabled: Boolean(orgId),
  });

  const membersQuery = useQuery({
    queryKey: ['org-members', orgId],
    queryFn: () => organizationsApi.listMembers(orgId!),
    enabled: Boolean(orgId),
  });

  const [orgName, setOrgName] = useState('');
  const [institution, setInstitution] = useState('');
  const [orgType, setOrgType] = useState('');
  const [description, setDescription] = useState('');

  // Approval category builder modal
  const [catOpen, setCatOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [layers, setLayers] = useState<DraftLayer[]>([
    { layer_name: 'Faculty Review', approver_user_id: '' },
  ]);
  const [postEventRequired, setPostEventRequired] = useState(false);
  const [postEventLayers, setPostEventLayers] = useState<DraftLayer[]>([
    { layer_name: 'Faculty Report Review', approver_user_id: '' },
  ]);

  useEffect(() => {
    if (orgQuery.data) {
      setOrgName(orgQuery.data.name);
      setInstitution(orgQuery.data.institution);
      setOrgType(orgQuery.data.org_type);
      setDescription(orgQuery.data.description);
    }
  }, [orgQuery.data]);

  const updateProfileMutation = useMutation({
    mutationFn: () =>
      organizationsApi.update(orgId!, {
        name: orgName.trim(),
        institution: institution.trim(),
        org_type: orgType.trim(),
        description: description.trim(),
      }),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ['organization', orgId] });
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      Alert.alert('Saved', 'Organization profile updated.');
    },
    onError: (err) => {
      Alert.alert(
        'Update failed',
        err instanceof ApiError ? err.message : 'Unable to update organization profile.'
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: (patch: {
      require_digital_signature_on_approve?: boolean;
      encrypt_confidential_documents?: boolean;
      allow_parallel_steps?: boolean;
    }) => organizationsApi.updateSettings(orgId!, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-settings', orgId] });
    },
    onError: (err) => {
      Alert.alert(
        'Permission or update error',
        err instanceof ApiError ? err.message : 'Unable to update organization settings.'
      );
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: () =>
      organizationsApi.createApprovalCategory(orgId!, {
        name: catName.trim(),
        layers: layers.map((l) => ({
          layer_name: l.layer_name.trim(),
          approver_user_id: l.approver_user_id,
        })),
        post_event_report_required: postEventRequired,
        post_event_layers: postEventRequired
          ? postEventLayers.map((l) => ({
              layer_name: l.layer_name.trim(),
              approver_user_id: l.approver_user_id,
            }))
          : [],
        post_event_reviewer_user_id: postEventRequired
          ? postEventLayers[0]?.approver_user_id || null
          : null,
      }),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCatOpen(false);
      setCatName('');
      setLayers([{ layer_name: 'Faculty Review', approver_user_id: '' }]);
      setPostEventRequired(false);
      setPostEventLayers([{ layer_name: 'Faculty Report Review', approver_user_id: '' }]);
      queryClient.invalidateQueries({ queryKey: ['approval-categories', orgId] });
    },
    onError: (err) => {
      Alert.alert(
        'Category error',
        err instanceof ApiError ? err.message : 'Unable to create approval category.'
      );
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (catId: string) =>
      organizationsApi.deleteApprovalCategory(orgId!, catId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-categories', orgId] });
    },
    onError: (err) => {
      Alert.alert(
        'Delete failed',
        err instanceof ApiError ? err.message : 'Unable to delete category.'
      );
    },
  });

  const deleteOrgMutation = useMutation({
    mutationFn: () => organizationsApi.delete(orgId!),
    onSuccess: async () => {
      setActiveOrgId(null);
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      router.replace('/(app)/organizations');
    },
    onError: (err) => {
      Alert.alert(
        'Delete failed',
        err instanceof ApiError ? err.message : 'Unable to delete organization.'
      );
    },
  });

  if (settingsQuery.isLoading) return <LoadingState label="Loading organization settings..." />;
  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <ErrorState
        message={
          settingsQuery.error instanceof ApiError
            ? settingsQuery.error.message
            : 'Unable to load organization settings.'
        }
        onRetry={() => settingsQuery.refetch()}
      />
    );
  }

  const s = settingsQuery.data;
  const members = membersQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const canEditOrg = Boolean(
    orgQuery.data?.current_user_permissions?.includes('org:write')
  );
  const canDeleteOrg = Boolean(
    orgQuery.data?.current_user_permissions?.includes('org:delete')
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Organization Settings' }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Organization Profile */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Organization Profile</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={orgName}
            onChangeText={setOrgName}
            editable={canEditOrg}
          />
          <Text style={styles.label}>Institution</Text>
          <TextInput
            style={styles.input}
            value={institution}
            onChangeText={setInstitution}
            editable={canEditOrg}
          />
          <Text style={styles.label}>Type</Text>
          <TextInput
            style={styles.input}
            value={orgType}
            onChangeText={setOrgType}
            editable={canEditOrg}
          />
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
            multiline
            value={description}
            onChangeText={setDescription}
            editable={canEditOrg}
          />
          {canEditOrg && (
            <Pressable
              style={styles.primaryBtn}
              disabled={updateProfileMutation.isPending}
              onPress={() => updateProfileMutation.mutate()}
            >
              {updateProfileMutation.isPending ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Save Profile</Text>
              )}
            </Pressable>
          )}
        </View>

        {/* Approval Categories & Workflows */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Approval Categories</Text>
            {canEditOrg && (
              <Pressable style={styles.smallBtn} onPress={() => setCatOpen(true)}>
                <Text style={styles.smallBtnText}>+ New Category</Text>
              </Pressable>
            )}
          </View>
          {categories.length === 0 ? (
            <Text style={styles.rowSub}>
              No approval categories configured yet. Add a category with 1+ approver layers.
            </Text>
          ) : (
            categories.map((cat) => (
              <View key={cat.id} style={styles.catBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.catName}>{cat.name}</Text>
                  {canEditOrg && (
                    <Pressable
                      onPress={() =>
                        Alert.alert('Delete Category', `Delete "${cat.name}"?`, [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: () => deleteCategoryMutation.mutate(cat.id),
                          },
                        ])
                      }
                    >
                      <Text style={styles.deleteLink}>Delete</Text>
                    </Pressable>
                  )}
                </View>
                {cat.layers.map((l) => (
                  <Text key={`${cat.id}-${l.layer_order}`} style={styles.layerText}>
                    {l.layer_order}. {l.layer_name} → {l.approver_name} ({l.approver_role})
                  </Text>
                ))}
              </View>
            ))
          )}
        </View>

        {/* Workflow & Security Controls */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Workflow & Security Controls</Text>
          {!canEditOrg && (
            <Text style={styles.rowSub}>
              Read-only: only organization admins can change organization profile or security settings.
            </Text>
          )}

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>RSA-PSS Digital Signature on Approve</Text>
              <Text style={styles.rowSub}>
                Require cryptographic signing when reviewers approve requests.
              </Text>
            </View>
            <Switch
              disabled={!canEditOrg}
              value={s.require_digital_signature_on_approve}
              onValueChange={(val) =>
                updateMutation.mutate({ require_digital_signature_on_approve: val })
              }
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Encrypt Confidential Documents</Text>
              <Text style={styles.rowSub}>
                Enable AES-256-GCM + RSA-OAEP envelope encryption on upload.
              </Text>
            </View>
            <Switch
              disabled={!canEditOrg}
              value={s.encrypt_confidential_documents}
              onValueChange={(val) =>
                updateMutation.mutate({ encrypt_confidential_documents: val })
              }
            />
          </View>

          <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Allow Parallel Approval Steps</Text>
              <Text style={styles.rowSub}>
                Allow multiple reviewers in the same layer to decide concurrently.
              </Text>
            </View>
            <Switch
              disabled={!canEditOrg}
              value={s.allow_parallel_steps}
              onValueChange={(val) => updateMutation.mutate({ allow_parallel_steps: val })}
            />
          </View>
        </View>

        {canDeleteOrg && (
          <View style={styles.dangerCard}>
            <Text style={styles.dangerTitle}>Danger Zone</Text>
            <Text style={styles.dangerSub}>
              Deleting this organization removes all approvals, workflows, and team memberships.
            </Text>
            <Pressable
              style={styles.deleteBtn}
              disabled={deleteOrgMutation.isPending}
              onPress={() =>
                Alert.alert(
                  'Delete Organization',
                  'This permanently deletes the organization and all its data. Continue?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => deleteOrgMutation.mutate(),
                    },
                  ]
                )
              }
            >
              {deleteOrgMutation.isPending ? (
                <ActivityIndicator color={colors.danger} />
              ) : (
                <Text style={styles.deleteBtnText}>Delete Organization</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* New Approval Category Modal */}
      <Modal
        visible={catOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCatOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Approval Category</Text>
            <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: spacing[3] }}>
              <TextInput
                style={styles.input}
                placeholder="Category Name (e.g., Technical Event)"
                placeholderTextColor={colors.textMuted}
                value={catName}
                onChangeText={setCatName}
              />

              {layers.map((layer, idx) => {
                const usedByOthers = new Set(
                  layers
                    .filter((_, i) => i !== idx)
                    .map((l) => l.approver_user_id)
                    .filter(Boolean)
                );
                return (
                  <View key={idx} style={styles.layerCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.layerHeading}>Layer {idx + 1}</Text>
                      {layers.length > 1 && (
                        <Pressable
                          onPress={() =>
                            setLayers((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Text style={styles.deleteLink}>Remove</Text>
                        </Pressable>
                      )}
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Layer Name (e.g., HOD Review)"
                      placeholderTextColor={colors.textMuted}
                      value={layer.layer_name}
                      onChangeText={(txt) =>
                        setLayers((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, layer_name: txt } : l))
                        )
                      }
                    />
                    <Text style={styles.label}>Select Approver</Text>
                    <View style={{ gap: 6 }}>
                      {members.map((m) => {
                        const disabled = usedByOthers.has(m.user_id);
                        const active = layer.approver_user_id === m.user_id;
                        return (
                          <Pressable
                            key={m.user_id}
                            disabled={disabled}
                            style={[
                              styles.approverOption,
                              active && styles.approverActive,
                              disabled && { opacity: 0.4 },
                            ]}
                            onPress={() =>
                              setLayers((prev) =>
                                prev.map((l, i) =>
                                  i === idx ? { ...l, approver_user_id: m.user_id } : l
                                )
                              )
                            }
                          >
                            <Text style={styles.approverText}>
                              {m.full_name} ({m.role})
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })}

              <Pressable
                style={styles.addLayerBtn}
                onPress={() =>
                  setLayers((prev) => [
                    ...prev,
                    { layer_name: '', approver_user_id: '' },
                  ])
                }
              >
                <Text style={styles.addLayerText}>+ Add Layer</Text>
              </Pressable>

              <View style={[styles.layerCard, { marginTop: spacing[3] }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.layerHeading}>Post-Event Report Required</Text>
                    <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                      Unlocks on the event date after pre-event approvals are granted.
                    </Text>
                  </View>
                  <Switch
                    value={postEventRequired}
                    onValueChange={(val) => {
                      setPostEventRequired(val);
                      if (!val) {
                        setPostEventLayers([
                          { layer_name: 'Faculty Report Review', approver_user_id: '' },
                        ]);
                      }
                    }}
                    trackColor={{ false: colors.borderStrong, true: colors.brand }}
                  />
                </View>

                {postEventRequired && (
                  <View style={{ marginTop: spacing[2], gap: 10 }}>
                    {postEventLayers.map((peLayer, peIdx) => (
                      <View
                        key={peIdx}
                        style={{
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderRadius: radius.md,
                          padding: spacing[2],
                          gap: 6,
                        }}
                      >
                        <View style={styles.rowBetween}>
                          <Text style={styles.label}>Post-Event Layer {peIdx + 1}</Text>
                          {postEventLayers.length > 1 && (
                            <Pressable
                              onPress={() =>
                                setPostEventLayers((prev) =>
                                  prev.filter((_, i) => i !== peIdx)
                                )
                              }
                            >
                              <Text style={styles.deleteLink}>Remove</Text>
                            </Pressable>
                          )}
                        </View>
                        <TextInput
                          style={styles.input}
                          placeholder="Layer Name (e.g., Faculty Report Review)"
                          placeholderTextColor={colors.textMuted}
                          value={peLayer.layer_name}
                          onChangeText={(txt) =>
                            setPostEventLayers((prev) =>
                              prev.map((l, i) =>
                                i === peIdx ? { ...l, layer_name: txt } : l
                              )
                            )
                          }
                        />
                        <Text style={styles.label}>Select Reviewer</Text>
                        <View style={{ gap: 6 }}>
                          {members.map((m) => {
                            const active = peLayer.approver_user_id === m.user_id;
                            return (
                              <Pressable
                                key={m.user_id}
                                style={[
                                  styles.approverOption,
                                  active && styles.approverActive,
                                ]}
                                onPress={() =>
                                  setPostEventLayers((prev) =>
                                    prev.map((l, i) =>
                                      i === peIdx
                                        ? { ...l, approver_user_id: m.user_id }
                                        : l
                                    )
                                  )
                                }
                              >
                                <Text style={styles.approverText}>
                                  {m.full_name} ({m.role})
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    ))}

                    <Pressable
                      style={styles.addLayerBtn}
                      onPress={() =>
                        setPostEventLayers((prev) => [
                          ...prev,
                          { layer_name: '', approver_user_id: '' },
                        ])
                      }
                    >
                      <Text style={styles.addLayerText}>+ Add Post-Event Layer</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </ScrollView>

            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setCatOpen(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.saveBtn}
                disabled={createCategoryMutation.isPending}
                onPress={() => {
                  if (
                    !catName.trim() ||
                    layers.some((l) => !l.layer_name.trim() || !l.approver_user_id)
                  ) {
                    Alert.alert(
                      'Incomplete Category',
                      'Enter a category name, layer names, and select an approver for every layer.'
                    );
                    return;
                  }
                  if (
                    postEventRequired &&
                    (postEventLayers.length === 0 ||
                      postEventLayers.some(
                        (l) => !l.layer_name.trim() || !l.approver_user_id
                      ))
                  ) {
                    Alert.alert(
                      'Post-Event Layers Required',
                      'Add at least one post-event layer with a name and reviewer.'
                    );
                    return;
                  }
                  createCategoryMutation.mutate();
                }}
              >
                {createCategoryMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.saveText}>Create Category</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing[4], gap: spacing[4], paddingBottom: spacing[8] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[2],
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceSubtle,
  },
  primaryBtn: {
    marginTop: spacing[2],
    backgroundColor: colors.brand,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  smallBtn: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: spacing[3],
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  smallBtnText: { fontSize: 12, fontWeight: '700', color: colors.brand },
  catBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[3],
    gap: 4,
  },
  catName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  layerText: { fontSize: 12, color: colors.textSecondary },
  deleteLink: { fontSize: 12, fontWeight: '700', color: colors.danger },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  rowSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  dangerCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.danger,
    padding: spacing[4],
    gap: spacing[2],
  },
  dangerTitle: { fontSize: 16, fontWeight: '700', color: colors.danger },
  dangerSub: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  deleteBtn: {
    marginTop: spacing[2],
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.danger,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  deleteBtnText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(23, 33, 43, 0.5)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing[2] },
  layerCard: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[3],
    gap: spacing[2],
  },
  layerHeading: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  approverOption: {
    padding: spacing[2],
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  approverActive: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  approverText: { fontSize: 13, color: colors.textPrimary },
  addLayerBtn: {
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.brand,
    alignItems: 'center',
  },
  addLayerText: { fontSize: 13, fontWeight: '700', color: colors.brand },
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
