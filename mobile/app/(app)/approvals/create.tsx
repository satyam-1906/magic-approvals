import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../src/api/approvals';
import { documentsApi } from '../../../src/api/documents';
import { organizationsApi } from '../../../src/api/organizations';
import { CustomDatePicker } from '../../../src/components/CustomDatePicker';
import { useAuthStore } from '../../../src/store/authStore';
import { radius, spacing, type ThemeColors } from '../../../src/theme/tokens';
import { useThemedStyles } from '../../../src/theme/useThemedStyles';
import type { RequirementCategory } from '../../../src/types/models';

interface DraftReq {
  category: RequirementCategory;
  label: string;
  value: string;
  estimated_cost?: string;
}

interface PickedFile {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
}

const STEPS = [
  'Organization',
  'Basic Info',
  'Requirements',
  'Documents',
  'Workflow',
  'Review',
];

export default function CreateApprovalScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeOrgId } = useAuthStore();

  const [step, setStep] = useState(0);
  const [selectedOrgId, setSelectedOrgId] = useState<string>(activeOrgId ?? '');
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('Technical Symposium');
  const [eventDate, setEventDate] = useState('');
  const [venue, setVenue] = useState('');
  const [overview, setOverview] = useState('');
  const [financeRequired, setFinanceRequired] = useState(false);

  // Requirements draft
  const [reqs, setReqs] = useState<DraftReq[]>([]);
  const [reqCat, setReqCat] = useState<RequirementCategory>('logistical');
  const [reqLabel, setReqLabel] = useState('');
  const [reqValue, setReqValue] = useState('');
  const [reqCost, setReqCost] = useState('');

  // Files
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [extractNote, setExtractNote] = useState<string | null>(null);
  const [extractedSummary, setExtractedSummary] = useState<Record<string, unknown>>({});
  const [extractedDates, setExtractedDates] = useState<{ label: string; date: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: orgs } = useQuery({
    queryKey: ['organizations'],
    queryFn: organizationsApi.list,
  });

  const effectiveOrgId = selectedOrgId || orgs?.[0]?.id || '';

  const { data: categories } = useQuery({
    queryKey: ['approval-categories', effectiveOrgId],
    queryFn: () => organizationsApi.listApprovalCategories(effectiveOrgId),
    enabled: Boolean(effectiveOrgId),
  });

  const selectedCategory =
    categories?.find((c) => c.id === selectedCatId) ?? categories?.[0] ?? null;

  const runExtractionAutofill = async (picked: PickedFile) => {
    setExtracting(true);
    setExtractNote(null);
    try {
      const res = await approvalsApi.extractDocument({
        uri: picked.uri,
        name: picked.name,
        mimeType: picked.mimeType,
      });
      if (!title.trim() && res.event_details.title) {
        setTitle(res.event_details.title);
      }
      if (
        (!eventType.trim() || eventType === 'Technical Symposium') &&
        res.event_details.event_type
      ) {
        setEventType(res.event_details.event_type);
      }
      if (!eventDate.trim() && res.event_details.event_date) {
        setEventDate(res.event_details.event_date);
      }
      if (!venue.trim() && res.event_details.venue) {
        setVenue(res.event_details.venue);
      }
      if (!overview.trim() && res.summary.overview) {
        setOverview(res.summary.overview);
      }
      if (res.summary) {
        setExtractedSummary((prev) => ({ ...res.summary, ...prev }));
      }
      if (res.important_dates?.length && extractedDates.length === 0) {
        setExtractedDates(res.important_dates);
      }
      if (res.requirements?.length) {
        setReqs((prev) => {
          const seen = new Set(prev.map((r) => `${r.category}:${r.label.toLowerCase()}`));
          const additions: DraftReq[] = [];
          for (const r of res.requirements) {
            const k = `${r.category}:${r.label.toLowerCase()}`;
            if (seen.has(k)) continue;
            seen.add(k);
            additions.push({
              category: r.category,
              label: r.label,
              value: r.value,
              estimated_cost:
                r.estimated_cost !== null && r.estimated_cost !== undefined
                  ? String(r.estimated_cost)
                  : undefined,
            });
          }
          return [...prev, ...additions];
        });
      }
      if (res.model_used) {
        setExtractNote(
          `Auto-filled empty fields & ${res.requirements?.length ?? 0} requirements via ${res.model_used}.`
        );
      }
    } catch {
      // keep user-entered values intact if extraction is unavailable
    } finally {
      setExtracting(false);
    }
  };

  const pickDocument = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/png', 'image/jpeg'],
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      const picked: PickedFile = {
        uri: a.uri,
        name: a.name,
        mimeType: a.mimeType || 'application/pdf',
        size: a.size,
      };
      setFiles((prev) => [...prev, picked]);
      void runExtractionAutofill(picked);
    }
  };

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      const picked: PickedFile = {
        uri: a.uri,
        name: a.fileName || `image_${Date.now()}.jpg`,
        mimeType: a.mimeType || 'image/jpeg',
        size: a.fileSize,
      };
      setFiles((prev) => [...prev, picked]);
      void runExtractionAutofill(picked);
    }
  };

  const handleFinish = async (publishNow: boolean) => {
    if (!effectiveOrgId) {
      setError('Select an organization.');
      return;
    }
    if (!selectedCategory) {
      setError('Select an approval category (an admin must configure one in Org Settings).');
      return;
    }
    if (title.trim().length < 3) {
      setError('Approval title must be at least 3 characters.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await approvalsApi.create(effectiveOrgId, {
        title: title.trim(),
        category_id: selectedCategory.id,
        event_type: eventType.trim() || 'Institutional Event',
        event_date: eventDate.trim() || 'TBD',
        venue: venue.trim() || 'Not specified',
        summary_json: {
          ...extractedSummary,
          overview: overview.trim() || String(extractedSummary.overview || 'Not specified'),
        },
        important_dates: extractedDates,
        finance_required: financeRequired,
        submit_immediately: false,
      });

      for (const r of reqs) {
        await approvalsApi.addRequirement(created.id, {
          category: r.category,
          label: r.label,
          value: r.value,
          estimated_cost: r.estimated_cost ? Number(r.estimated_cost) : undefined,
        });
      }

      for (const f of files) {
        await documentsApi.upload(created.id, f);
      }

      if (publishNow) {
        await approvalsApi.submit(created.id);
      }

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ['approvals', effectiveOrgId] });
      router.replace(`/(app)/approvals/${created.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create approval.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>
          New Approval ({step + 1}/{STEPS.length}: {STEPS[step]})
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {error && (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{error}</Text>
          </View>
        )}

        {step === 0 && (
          <View style={styles.card}>
            <Text style={styles.heading}>1. Select Organization</Text>
            {(orgs ?? []).map((o) => {
              const active = o.id === effectiveOrgId;
              return (
                <Pressable
                  key={o.id}
                  style={[styles.choiceRow, active && styles.choiceActive]}
                  onPress={() => {
                    setSelectedOrgId(o.id);
                    setSelectedCatId('');
                  }}
                >
                  <Text style={styles.choiceTitle}>{o.name}</Text>
                  <Text style={styles.choiceSub}>{o.current_user_role}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.heading}>2. Basic Details & Category</Text>
            <Text style={styles.label}>Approval Category (Required)</Text>
            {!categories || categories.length === 0 ? (
              <Text style={styles.warnText}>
                No approval categories configured for this organization yet.
              </Text>
            ) : (
              categories.map((cat) => {
                const active = selectedCategory?.id === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    style={[styles.choiceRow, active && styles.choiceActive]}
                    onPress={() => setSelectedCatId(cat.id)}
                  >
                    <Text style={styles.choiceTitle}>{cat.name}</Text>
                    <Text style={styles.choiceSub}>
                      {cat.layers.length} layers
                    </Text>
                  </Pressable>
                );
              })
            )}

            <Pressable
              style={[styles.choiceRow, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }]}
              disabled={extracting}
              onPress={pickDocument}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.choiceTitle}>
                  {extracting ? 'Extracting with Gemini VLM...' : 'Upload Document to Auto-Fill'}
                </Text>
                <Text style={styles.choiceSub}>
                  {extractNote || 'Prefills only empty fields & requirements from PDF/Image.'}
                </Text>
              </View>
              {extracting ? (
                <ActivityIndicator color={colors.brand} size="small" />
              ) : (
                <Ionicons name="sparkles-outline" size={18} color={colors.brand} />
              )}
            </Pressable>

            <Text style={styles.label}>Title</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Annual Tech Symposium 2026"
              placeholderTextColor={colors.inkMuted}
            />
            <Text style={styles.label}>Event Type</Text>
            <TextInput
              style={styles.input}
              value={eventType}
              onChangeText={setEventType}
              placeholder="e.g., Technical Symposium"
              placeholderTextColor={colors.inkMuted}
            />
            <Text style={styles.label}>Event Date</Text>
            <CustomDatePicker
              value={eventDate}
              onChange={setEventDate}
              placeholder="Select event date"
            />
            <Text style={styles.label}>Venue</Text>
            <TextInput
              style={styles.input}
              value={venue}
              onChangeText={setVenue}
              placeholder="e.g., Main Auditorium"
              placeholderTextColor={colors.inkMuted}
            />
            <Text style={styles.label}>Overview</Text>
            <TextInput
              style={[styles.input, { height: 84, textAlignVertical: 'top', paddingTop: 10 }]}
              value={overview}
              onChangeText={setOverview}
              multiline
              placeholder="Objectives and event summary..."
              placeholderTextColor={colors.inkMuted}
            />

            <Pressable
              onPress={() => setFinanceRequired((prev) => !prev)}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 10,
                marginTop: spacing[3],
                padding: spacing[3],
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: financeRequired ? colors.brand : colors.border,
                backgroundColor: financeRequired ? colors.brandSoft : colors.surfaceSubtle,
              }}
            >
              <Ionicons
                name={financeRequired ? 'checkbox' : 'square-outline'}
                size={20}
                color={financeRequired ? colors.brand : colors.inkMuted}
                style={{ marginTop: 1 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>
                  Finance Required
                </Text>
                <Text style={{ fontSize: 11, color: colors.inkMuted, marginTop: 2 }}>
                  Requires uploading bills &amp; receipts for finance verification alongside the post-event report.
                </Text>
              </View>
            </Pressable>
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <Text style={styles.heading}>3. Requirements (Optional)</Text>
            <View style={styles.catRow}>
              {(['logistical', 'financial', 'administrative'] as const).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setReqCat(c)}
                  style={[styles.catPill, reqCat === c && styles.catPillActive]}
                >
                  <Text
                    style={[
                      styles.catPillText,
                      reqCat === c && { color: '#FFFFFF' },
                    ]}
                  >
                    {c}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={reqLabel}
              onChangeText={setReqLabel}
              placeholder="Requirement name (e.g., Main Auditorium)"
              placeholderTextColor={colors.inkMuted}
            />
            <TextInput
              style={styles.input}
              value={reqValue}
              onChangeText={setReqValue}
              placeholder="Specification or quantity"
              placeholderTextColor={colors.inkMuted}
            />
            <TextInput
              style={styles.input}
              value={reqCost}
              onChangeText={setReqCost}
              keyboardType="numeric"
              placeholder="Estimated cost in INR (optional)"
              placeholderTextColor={colors.inkMuted}
            />
            <Pressable
              style={styles.secondaryBtn}
              onPress={() => {
                if (!reqLabel.trim() || !reqValue.trim()) return;
                setReqs((prev) => [
                  ...prev,
                  {
                    category: reqCat,
                    label: reqLabel.trim(),
                    value: reqValue.trim(),
                    estimated_cost: reqCost.trim() || undefined,
                  },
                ]);
                setReqLabel('');
                setReqValue('');
                setReqCost('');
              }}
            >
              <Text style={styles.secondaryBtnText}>+ Add Requirement</Text>
            </Pressable>

            {reqs.map((r, i) => (
              <View key={i} style={styles.reqItem}>
                <Text style={styles.choiceTitle}>
                  [{r.category}] {r.label}
                </Text>
                <Text style={styles.choiceSub}>{r.value}</Text>
              </View>
            ))}
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.heading}>4. Supporting Documents</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Pressable style={[styles.secondaryBtn, { flex: 1 }]} onPress={pickDocument}>
                <Text style={styles.secondaryBtnText}>Pick PDF / File</Text>
              </Pressable>
              <Pressable style={[styles.secondaryBtn, { flex: 1 }]} onPress={pickImage}>
                <Text style={styles.secondaryBtnText}>Pick Image</Text>
              </Pressable>
            </View>
            {files.map((f, idx) => (
              <View key={idx} style={styles.reqItem}>
                <Text style={styles.choiceTitle}>{f.name}</Text>
                <Text style={styles.choiceSub}>
                  {f.mimeType} {f.size ? `· ${(f.size / 1024).toFixed(1)} KB` : ''}
                </Text>
              </View>
            ))}
          </View>
        )}

        {step === 4 && (
          <View style={styles.card}>
            <Text style={styles.heading}>5. Workflow Route</Text>
            {selectedCategory ? (
              selectedCategory.layers.map((l) => (
                <View key={l.layer_order} style={styles.reqItem}>
                  <Text style={styles.choiceTitle}>
                    {l.layer_order}. {l.layer_name}
                  </Text>
                  <Text style={styles.choiceSub}>
                    {l.approver_name} ({l.approver_role})
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.warnText}>No category selected.</Text>
            )}
          </View>
        )}

        {step === 5 && (
          <View style={styles.card}>
            <Text style={styles.heading}>6. Review & Submit</Text>
            <Text style={styles.choiceTitle}>{title || 'Untitled Approval'}</Text>
            <Text style={styles.choiceSub}>
              Category: {selectedCategory?.name ?? 'None'} · {eventDate || 'TBD'} · {venue || 'Not specified'}
            </Text>
            <Text style={styles.choiceSub}>
              {reqs.length} requirements · {files.length} attached files
            </Text>

            <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
              <Pressable
                style={styles.primaryBtn}
                onPress={() => void handleFinish(true)}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Publish Approval</Text>
                )}
              </Pressable>
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => void handleFinish(false)}
                disabled={submitting}
              >
                <Text style={styles.secondaryBtnText}>Save as Draft</Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={[styles.navBtn, step === 0 && { opacity: 0.4 }]}
          disabled={step === 0}
          onPress={() => setStep((s) => Math.max(0, s - 1))}
        >
          <Text style={styles.navBtnText}>Back</Text>
        </Pressable>
        {step < STEPS.length - 1 && (
          <Pressable
            style={styles.nextBtn}
            onPress={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
          >
            <Text style={styles.nextBtnText}>Next</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  container: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  heading: { fontSize: 16, fontWeight: '700', color: colors.ink },
  label: { fontSize: 12, fontWeight: '600', color: colors.inkSecondary },
  input: {
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.ink,
  },
  choiceRow: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  choiceActive: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  choiceTitle: { fontSize: 13, fontWeight: '600', color: colors.ink },
  choiceSub: { fontSize: 12, color: colors.inkSecondary },
  catRow: { flexDirection: 'row', gap: spacing.xs },
  catPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  catPillActive: { backgroundColor: colors.brand },
  catPillText: { fontSize: 12, fontWeight: '600', color: colors.inkSecondary, textTransform: 'capitalize' },
  reqItem: {
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.md,
    gap: 2,
  },
  primaryBtn: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  secondaryBtn: {
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  errBox: { backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: spacing.md },
  errText: { fontSize: 13, color: colors.danger },
  warnText: { fontSize: 12, color: colors.warning },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  navBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  navBtnText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  nextBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
  },
  nextBtnText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
});
