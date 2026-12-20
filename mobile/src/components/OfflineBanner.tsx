import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemeStore } from '../store/themeStore';
import { spacing } from '../theme/tokens';

function isNetworkFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('network request failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('timed out') ||
    msg.includes('network error')
  );
}

export function OfflineBanner() {
  const queryClient = useQueryClient();
  const theme = useThemeStore((s) => s.colors);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated') return;
      const state = event.query.state;
      if (state.status === 'error' && isNetworkFailure(state.error)) {
        setOffline(true);
      } else if (state.status === 'success') {
        setOffline(false);
      }
    });
    return unsubscribe;
  }, [queryClient]);

  if (!offline) return null;

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: theme.warningBg, borderBottomColor: theme.border },
      ]}
    >
      <View style={styles.left}>
        <Ionicons name="cloud-offline-outline" size={16} color={theme.warning} />
        <Text style={[styles.text, { color: theme.textPrimary }]} numberOfLines={1}>
          Connection issue — showing cached data
        </Text>
      </View>
      <Pressable
        onPress={() => {
          setOffline(false);
          void queryClient.invalidateQueries();
        }}
        hitSlop={8}
      >
        <Text style={[styles.retry, { color: theme.brand }]}>Retry</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: spacing[2],
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
  retry: {
    fontSize: 12,
    fontWeight: '700',
  },
});
