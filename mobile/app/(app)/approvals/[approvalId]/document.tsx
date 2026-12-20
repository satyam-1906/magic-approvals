import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../../src/api/approvals';
import { ApiError } from '../../../../src/api/client';
import { documentsApi } from '../../../../src/api/documents';
import { EmptyState, ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { useAuthStore } from '../../../../src/store/authStore';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';
import type { ApprovalDocument } from '../../../../src/types/models';

export default function ApprovalDocumentsScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { approvalId } = useLocalSearchParams<{ approvalId: string }>();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ['approval', approvalId],
    queryFn: () => approvalsApi.get(approvalId!),
    enabled: Boolean(approvalId),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: { uri: string; name: string; mimeType: string }) =>
      documentsApi.upload(approvalId!, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval', approvalId] });
      Alert.alert('Uploaded', 'Document uploaded and hashed securely.');
    },
    onError: (err) => {
      Alert.alert('Upload failed', err instanceof ApiError ? err.message : 'Unable to upload file.');
    },
  });

  const handlePickUpload = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    uploadMutation.mutate({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType || 'application/pdf',
    });
  };

  const handleOpenDocument = async (doc: ApprovalDocument) => {
    try {
      setDownloadingId(doc.id);
      const { localUri, mimeType } = await documentsApi.downloadToCache(approvalId!, doc);
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Downloaded', `Saved locally to cache: ${doc.filename}`);
        return;
      }
      await Sharing.shareAsync(localUri, {
        mimeType,
        dialogTitle: doc.filename,
      });
    } catch (err) {
      Alert.alert(
        'Document error',
        err instanceof ApiError ? err.message : 'Unable to download or preview document.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  if (detailQuery.isLoading) return <LoadingState label="Loading documents..." />;
  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ErrorState
        message="Unable to load documents."
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const docs = detailQuery.data.documents;
  const canUpload =
    user?.id === detailQuery.data.created_by &&
    !['approved', 'rejected', 'cancelled'].includes(detailQuery.data.status);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Approval Documents' }} />
      <View style={styles.headerBar}>
        <Text style={styles.headerText}>
          {docs.length} {docs.length === 1 ? 'document' : 'documents'} attached
        </Text>
        {canUpload && (
          <Pressable
            style={styles.uploadBtn}
            disabled={uploadMutation.isPending}
            onPress={handlePickUpload}
          >
            {uploadMutation.isPending ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <Text style={styles.uploadBtnText}>+ Upload PDF / Image</Text>
            )}
          </Pressable>
        )}
      </View>

      <FlatList
        data={docs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No documents attached"
            subtitle="Upload a PDF or supporting image for reviewers to inspect."
          />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.filename} numberOfLines={2}>
                {item.filename}
              </Text>
              <View style={styles.versionBadge}>
                <Text style={styles.versionText}>v{item.version}</Text>
              </View>
            </View>

            <Text style={styles.meta}>
              {(item.size_bytes / 1024).toFixed(1)} KB · {item.mime_type}
            </Text>
            <Text style={styles.meta}>
              SHA-256: {item.sha256_hash.slice(0, 16)}...
              {item.is_encrypted ? ' · AES-256-GCM Encrypted' : ''}
            </Text>
            <Text style={styles.meta}>
              Uploaded {new Date(item.created_at).toLocaleString()}
            </Text>

            <Pressable
              style={styles.openBtn}
              disabled={downloadingId === item.id}
              onPress={() => handleOpenDocument(item)}
            >
              {downloadingId === item.id ? (
                <ActivityIndicator color={colors.brand} size="small" />
              ) : (
                <Text style={styles.openBtnText}>Download & Open Native Viewer</Text>
              )}
            </Pressable>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  uploadBtn: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
    minHeight: 38,
    justifyContent: 'center',
  },
  uploadBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  list: { padding: spacing[4], gap: spacing[3] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[1],
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing[2] },
  filename: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  versionBadge: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  versionText: { fontSize: 12, fontWeight: '700', color: colors.brand },
  meta: { fontSize: 12, color: colors.textSecondary },
  openBtn: {
    marginTop: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
  },
  openBtnText: { color: colors.brand, fontWeight: '700', fontSize: 13 },
});
