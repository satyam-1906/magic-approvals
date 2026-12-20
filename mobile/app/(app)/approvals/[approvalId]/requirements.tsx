import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../../src/api/approvals';
import { ApiError } from '../../../../src/api/client';
import { EmptyState, ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { useAuthStore } from '../../../../src/store/authStore';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';
import type { Requirement, RequirementCategory, RequirementStatus } from '../../../../src/types/models';

const CATEGORIES: { key: RequirementCategory; label: string }[] = [
  { key: 'logistical', label: 'Logistical Requirements' },
  { key: 'financial', label: 'Financial Requirements' },
  { key: 'administrative', label: 'Administrative Requirements' },
];

const STATUSES: RequirementStatus[] = [
  'identified',
  'needs_confirmation',
  'satisfied',
  'blocked',
];

export default function ApprovalRequirementsScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { approvalId } = useLocalSearchParams<{ approvalId: string }>();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [addOpen, setAddOpen] = useState(false);
  const [editingReq, setEditingReq] = useState<Requirement | null>(null);

  const [category, setCategory] = useState<RequirementCategory>('logistical');
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [department, setDepartment] = useState('');

  const detailQuery = useQuery({
    queryKey: ['approval', approvalId],
    queryFn: () => approvalsApi.get(approvalId!),
    enabled: Boolean(approvalId),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      approvalsApi.addRequirement(approvalId!, {
        category,
        label: label.trim(),
        value: value.trim() || 'Not specified',
        estimated_cost: estimatedCost ? Number(estimatedCost) : undefined,
        responsible_department: department.trim() || undefined,
      }),
    onSuccess: () => {
      setAddOpen(false);
      setLabel('');
      setValue('');
      setEstimatedCost('');
      setDepartment('');
      queryClient.invalidateQueries({ queryKey: ['approval', approvalId] });
    },
    onError: (err) => {
      Alert.alert('Error', err instanceof ApiError ? err.message : 'Unable to add requirement.');
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ reqId, status }: { reqId: string; status: RequirementStatus }) =>
      approvalsApi.updateRequirement(approvalId!, reqId, { status }),
    onSuccess: () => {
      setEditingReq(null);
      queryClient.invalidateQueries({ queryKey: ['approval', approvalId] });
    },
    onError: (err) => {
      Alert.alert('Error', err instanceof ApiError ? err.message : 'Unable to update requirement.');
    },
  });

  if (detailQuery.isLoading) return <LoadingState label="Loading requirements..." />;
  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ErrorState
        message="Unable to load requirements."
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const requirements = detailQuery.data.requirements;
  const canEditRequirements =
    user?.id === detailQuery.data.created_by &&
    !['approved', 'rejected', 'cancelled'].includes(detailQuery.data.status);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Extracted Requirements' }} />
      <View style={styles.topBar}>
        <Text style={styles.topCount}>{requirements.length} requirements</Text>
        {canEditRequirements && (
          <Pressable style={styles.addBtn} onPress={() => setAddOpen(true)}>
            <Text style={styles.addBtnText}>+ Add Requirement</Text>
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {requirements.length === 0 ? (
          <EmptyState
            title="No requirements recorded"
            subtitle="Add logistical, financial, or administrative requirements for reviewers."
          />
        ) : (
          CATEGORIES.map((cat) => {
            const items = requirements.filter((r) => r.category === cat.key);
            const isCollapsed = Boolean(collapsed[cat.key]);
            return (
              <View key={cat.key} style={styles.sectionCard}>
                <Pressable
                  style={styles.sectionHeader}
                  onPress={() =>
                    setCollapsed((prev) => ({ ...prev, [cat.key]: !prev[cat.key] }))
                  }
                >
                  <Text style={styles.sectionTitle}>
                    {cat.label} ({items.length})
                  </Text>
                  <Text style={styles.chevron}>{isCollapsed ? 'Show' : 'Hide'}</Text>
                </Pressable>

                {!isCollapsed &&
                  (items.length === 0 ? (
                    <Text style={styles.emptyCat}>No {cat.key} items.</Text>
                  ) : (
                    items.map((req) => (
                      <Pressable
                        key={req.id}
                        style={styles.reqRow}
                        disabled={!canEditRequirements}
                        onPress={() => canEditRequirements && setEditingReq(req)}
                      >
                        <View style={styles.reqTop}>
                          <Text style={styles.reqLabel}>{req.label}</Text>
                          <View style={styles.statusPill}>
                            <Text style={styles.statusText}>
                              {req.status.replace(/_/g, ' ')}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.reqValue}>{req.value}</Text>
                        <View style={styles.reqMetaRow}>
                          {req.estimated_cost !== null && req.estimated_cost !== undefined && (
                            <Text style={styles.reqMeta}>
                              Est: ₹{Number(req.estimated_cost).toLocaleString('en-IN')}
                            </Text>
                          )}
                          {req.approved_cost !== null && req.approved_cost !== undefined && (
                            <Text style={styles.reqMeta}>
                              Approved: ₹{Number(req.approved_cost).toLocaleString('en-IN')}
                            </Text>
                          )}
                          {req.responsible_department && (
                            <Text style={styles.reqMeta}>{req.responsible_department}</Text>
                          )}
                        </View>
                        <Text style={styles.sourceRef}>{req.source_reference}</Text>
                      </Pressable>
                    ))
                  ))}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Add Requirement Modal */}
      <Modal visible={addOpen} transparent animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Requirement</Text>
            <View style={styles.chipRow}>
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c.key}
                  style={[styles.chip, category === c.key && styles.chipActive]}
                  onPress={() => setCategory(c.key)}
                >
                  <Text style={[styles.chipText, category === c.key && styles.chipTextActive]}>
                    {c.key}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="Label (e.g., Main Auditorium Audio)"
              placeholderTextColor={colors.textMuted}
              value={label}
              onChangeText={setLabel}
            />
            <TextInput
              style={styles.input}
              placeholder="Details / Value"
              placeholderTextColor={colors.textMuted}
              value={value}
              onChangeText={setValue}
            />
            <TextInput
              style={styles.input}
              placeholder="Estimated Cost in INR (optional)"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={estimatedCost}
              onChangeText={setEstimatedCost}
            />
            <TextInput
              style={styles.input}
              placeholder="Responsible Department (optional)"
              placeholderTextColor={colors.textMuted}
              value={department}
              onChangeText={setDepartment}
            />
            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setAddOpen(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, !label.trim() && { opacity: 0.5 }]}
                disabled={!label.trim() || addMutation.isPending}
                onPress={() => addMutation.mutate()}
              >
                {addMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.saveText}>Add</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Update Requirement Status Modal */}
      <Modal
        visible={editingReq !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingReq(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update Requirement Status</Text>
            <Text style={styles.modalSub}>{editingReq?.label}</Text>
            <View style={{ gap: spacing[2], marginTop: spacing[3] }}>
              {STATUSES.map((st) => (
                <Pressable
                  key={st}
                  style={[
                    styles.statusOption,
                    editingReq?.status === st && styles.statusOptionActive,
                  ]}
                  disabled={updateStatusMutation.isPending}
                  onPress={() =>
                    editingReq && updateStatusMutation.mutate({ reqId: editingReq.id, status: st })
                  }
                >
                  <Text style={styles.statusOptionText}>{st.replace(/_/g, ' ')}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              style={[styles.cancelBtn, { marginTop: spacing[3], alignSelf: 'flex-end' }]}
              onPress={() => setEditingReq(null)}
            >
              <Text style={styles.cancelText}>Close</Text>
            </Pressable>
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
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topCount: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  addBtn: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
  },
  addBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  scroll: { padding: spacing[4], gap: spacing[3], paddingBottom: spacing[8] },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  chevron: { fontSize: 12, fontWeight: '600', color: colors.brand },
  emptyCat: { fontSize: 13, color: colors.textMuted, marginTop: spacing[2] },
  reqRow: {
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  reqTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing[2] },
  reqLabel: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  statusPill: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  statusText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary, textTransform: 'capitalize' },
  reqValue: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  reqMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3], marginTop: 4 },
  reqMeta: { fontSize: 12, color: colors.brand, fontWeight: '600' },
  sourceRef: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(23, 33, 43, 0.5)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  modalSub: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  chipRow: { flexDirection: 'row', gap: spacing[2], marginVertical: spacing[3] },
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
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceSubtle,
    marginBottom: spacing[2],
  },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing[2], marginTop: spacing[2] },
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
  statusOption: {
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusOptionActive: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  statusOptionText: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, textTransform: 'capitalize' },
});
