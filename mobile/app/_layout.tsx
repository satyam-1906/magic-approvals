import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router, Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { usersApi } from '../src/api/users';
import {
  configureNotificationHandler,
  registerForPushNotificationsAsync,
} from '../src/services/pushNotifications';
import { getSecureTokens, useAuthStore } from '../src/store/authStore';
import { useThemeStore } from '../src/store/themeStore';
import { radius, spacing } from '../src/theme/tokens';

configureNotificationHandler();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const themeColors = useThemeStore((s) => s.colors);
  return (
    <View style={[ebStyles.container, { backgroundColor: themeColors.canvas }]}>
      <Text style={[ebStyles.title, { color: themeColors.ink }]}>Something went wrong</Text>
      <Text style={[ebStyles.message, { color: themeColors.inkSecondary }]}>{error.message}</Text>
      <Pressable
        style={[ebStyles.btn, { backgroundColor: themeColors.brand }]}
        onPress={retry}
      >
        <Text style={ebStyles.btnText}>Reload Screen</Text>
      </Pressable>
    </View>
  );
}

const ebStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  title: { fontSize: 18, fontWeight: '700' },
  message: { fontSize: 13, textAlign: 'center' },
  btn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  btnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export default function RootLayout() {
  const { isAuthenticated, setUser, clearSession, setRestoring, loadSavedOrgId } = useAuthStore();
  const { mode, colors: themeColors, loadSavedTheme } = useThemeStore();

  useEffect(() => {
    void loadSavedTheme();
  }, [loadSavedTheme]);

  useEffect(() => {
    if (isAuthenticated) {
      void registerForPushNotificationsAsync();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as
        | { approvalId?: string; category?: string }
        | undefined;
      if (data?.approvalId) {
        router.push(`/(app)/approvals/${data.approvalId}`);
      } else if (data?.category === 'invitations') {
        router.push('/(app)/organizations');
      } else {
        router.push('/(app)/notifications');
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { accessToken, refreshToken } = await getSecureTokens();
        if (!accessToken && !refreshToken) {
          if (mounted) setRestoring(false);
          return;
        }
        await loadSavedOrgId();
        const me = await usersApi.getMe();
        if (mounted) {
          setUser(me);
        }
      } catch {
        if (mounted) {
          await clearSession();
        }
      } finally {
        if (mounted) setRestoring(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [clearSession, loadSavedOrgId, setRestoring, setUser]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: themeColors.canvas }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade_from_bottom',
              animationDuration: 220,
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(app)" />
          </Stack>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
