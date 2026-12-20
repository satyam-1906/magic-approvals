import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../../src/api/approvals';
import { ApiError } from '../../../../src/api/client';
import { signaturesApi } from '../../../../src/api/signatures';
import { EmptyState, ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';
import type { SignatureVerification } from '../../../../src/types/models';

export default function ApprovalSignaturesScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { approvalId } = useLocalSearchParams<{ approvalId: string }>();
  const [results, setResults] = useState<Record<string, SignatureVerification>>({});
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ['approval', approvalId],
    queryFn: () => approvalsApi.get(approvalId!),
    enabled: Boolean(approvalId),
  });

  const verifyMutation = useMutation({
    mutationFn: (sigId: string) => signaturesApi.verify(sigId),
    onSuccess: (res) => {
      setResults((prev) => ({ ...prev, [res.signature_id]: res }));
      setVerifyingId(null);
    },
    onError: (err) => {
      setVerifyingId(null);
      Alert.alert(
        'Verification failed',
        err instanceof ApiError ? err.message : 'Unable to verify signature.'
      );
    },
  });

  if (detailQuery.isLoading) return <LoadingState label="Loading signatures..." />;
  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ErrorState
        message="Unable to load digital signatures."
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Digital Signatures' }} />
      <FlatList
        data={detailQuery.data.signatures}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No digital signatures yet"
            subtitle="Cryptographic RSA-PSS signatures appear when reviewers approve this request."
          />
        }
        renderItem={({ item }) => {
          const verification = results[item.id];
          return (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.signer}>{item.signer_name}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.decision_value}</Text>
                </View>
              </View>
              <Text style={styles.meta}>Algorithm: {item.algorithm}</Text>
              <Text style={styles.meta}>Document Version: v{item.document_version}</Text>
              <Text style={styles.meta}>
                Document Hash: {item.document_hash.slice(0, 20)}...
              </Text>
              <Text style={styles.meta}>
                Signed: {new Date(item.signed_at_iso).toLocaleString()}
              </Text>

              <Pressable
                style={styles.verifyBtn}
                disabled={verifyingId === item.id}
                onPress={() => {
                  setVerifyingId(item.id);
                  verifyMutation.mutate(item.id);
                }}
              >
                {verifyingId === item.id ? (
                  <ActivityIndicator color={colors.brand} size="small" />
                ) : (
                  <Text style={styles.verifyBtnText}>Verify Signature</Text>
                )}
              </Pressable>

              {verification && (
                <View
                  style={[
                    styles.verifyBox,
                    verification.is_signature_valid && verification.is_document_hash_matching
                      ? styles.verifyOk
                      : styles.verifyWarn,
                  ]}
                >
                  <Text style={styles.verifyStatus}>
                    Signature:{' '}
                    {verification.is_signature_valid ? 'Valid' : 'Invalid'} · Document Hash:{' '}
                    {verification.is_document_hash_matching ? 'Matching' : 'Modified'}
                  </Text>
                  <Text style={styles.disclaimer}>{verification.disclaimer}</Text>
                </View>
              )}
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[1],
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  signer: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  badge: {
    backgroundColor: colors.successBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.success, textTransform: 'capitalize' },
  meta: { fontSize: 12, color: colors.textSecondary },
  verifyBtn: {
    marginTop: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
  },
  verifyBtnText: { fontSize: 13, fontWeight: '700', color: colors.brand },
  verifyBox: {
    marginTop: spacing[3],
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
  },
  verifyOk: { backgroundColor: colors.successBg, borderColor: colors.success },
  verifyWarn: { backgroundColor: colors.dangerBg, borderColor: colors.danger },
  verifyStatus: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  disclaimer: { fontSize: 11, color: colors.textSecondary, marginTop: 4, lineHeight: 16 },
});
