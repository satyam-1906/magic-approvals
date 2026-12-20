import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { approvalsApi } from '../../../../src/api/approvals';
import { ApiError } from '../../../../src/api/client';
import { EmptyState, ErrorState, LoadingState } from '../../../../src/components/ScreenState';
import { radius, spacing, type ThemeColors } from '../../../../src/theme/tokens';
import { useThemedStyles } from '../../../../src/theme/useThemedStyles';
import type { CommentItem } from '../../../../src/types/models';

export default function ApprovalCommentsScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { approvalId } = useLocalSearchParams<{ approvalId: string }>();
  const queryClient = useQueryClient();

  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);

  const detailQuery = useQuery({
    queryKey: ['approval', approvalId],
    queryFn: () => approvalsApi.get(approvalId!),
    enabled: Boolean(approvalId),
  });

  const postMutation = useMutation({
    mutationFn: () =>
      approvalsApi.postComment(approvalId!, body.trim(), replyTo?.id),
    onSuccess: () => {
      setBody('');
      setReplyTo(null);
      queryClient.invalidateQueries({ queryKey: ['approval', approvalId] });
    },
    onError: (err) => {
      Alert.alert('Comment failed', err instanceof ApiError ? err.message : 'Unable to post comment.');
    },
  });

  if (detailQuery.isLoading) return <LoadingState label="Loading comments..." />;
  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ErrorState
        message="Unable to load comments."
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const comments = detailQuery.data.comments;
  const topLevel = comments.filter((c) => !c.parent_id);
  const repliesByParent = new Map<string, CommentItem[]>();
  for (const c of comments) {
    if (c.parent_id) {
      const list = repliesByParent.get(c.parent_id) ?? [];
      list.push(c);
      repliesByParent.set(c.parent_id, list);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Discussion & Comments' }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <FlatList
          data={topLevel}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No comments yet"
              subtitle="Start a discussion or ask for clarification on this approval."
            />
          }
          renderItem={({ item }) => {
            const replies = repliesByParent.get(item.id) ?? [];
            return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.author}>{item.author_name}</Text>
                  <Text style={styles.date}>
                    {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.body}>{item.body}</Text>
                <Pressable onPress={() => setReplyTo(item)} style={styles.replyLink}>
                  <Text style={styles.replyLinkText}>Reply</Text>
                </Pressable>

                {replies.length > 0 && (
                  <View style={styles.repliesWrap}>
                    {replies.map((r) => (
                      <View key={r.id} style={styles.replyCard}>
                        <Text style={styles.author}>{r.author_name}</Text>
                        <Text style={styles.body}>{r.body}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          }}
        />

        <View style={styles.composer}>
          {replyTo && (
            <View style={styles.replyBanner}>
              <Text style={styles.replyBannerText} numberOfLines={1}>
                Replying to {replyTo.author_name}
              </Text>
              <Pressable onPress={() => setReplyTo(null)}>
                <Text style={styles.replyBannerCancel}>Cancel</Text>
              </Pressable>
            </View>
          )}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Write a comment..."
              placeholderTextColor={colors.textMuted}
              value={body}
              onChangeText={setBody}
              multiline
            />
            <Pressable
              style={[styles.sendBtn, !body.trim() && { opacity: 0.5 }]}
              disabled={!body.trim() || postMutation.isPending}
              onPress={() => postMutation.mutate()}
            >
              {postMutation.isPending ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text style={styles.sendText}>Send</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  author: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  date: { fontSize: 11, color: colors.textMuted },
  body: { fontSize: 14, color: colors.textSecondary, marginTop: 4, lineHeight: 20 },
  replyLink: { marginTop: spacing[2], alignSelf: 'flex-start' },
  replyLinkText: { fontSize: 12, fontWeight: '600', color: colors.brand },
  repliesWrap: {
    marginTop: spacing[3],
    paddingLeft: spacing[3],
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
    gap: spacing[2],
  },
  replyCard: { backgroundColor: colors.surfaceSubtle, padding: spacing[2], borderRadius: radius.md },
  composer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing[3],
  },
  replyBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing[2],
    paddingHorizontal: spacing[2],
  },
  replyBannerText: { fontSize: 12, color: colors.brand, fontWeight: '600', flex: 1 },
  replyBannerCancel: { fontSize: 12, color: colors.danger, fontWeight: '600' },
  inputRow: { flexDirection: 'row', gap: spacing[2], alignItems: 'flex-end' },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    backgroundColor: colors.surfaceSubtle,
    color: colors.textPrimary,
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing[4],
    height: 42,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendText: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
