import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '../../src/api/notifications';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { OnboardingGateModal } from '../../src/components/OnboardingGateModal';
import { useAuthStore } from '../../src/store/authStore';
import { useThemeStore } from '../../src/store/themeStore';

export default function AppTabsLayout() {
  const { isAuthenticated, isRestoring } = useAuthStore();
  const theme = useThemeStore((s) => s.colors);

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    enabled: isAuthenticated,
  });

  if (!isRestoring && !isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  const unreadCount = notifications?.filter((n) => !n.is_read).length ?? 0;

  return (
    <>
      <OfflineBanner />
      <Tabs
        initialRouteName="dashboard"
        screenOptions={{
          headerShown: false,
          animation: 'shift',
          tabBarActiveTintColor: theme.brand,
          tabBarInactiveTintColor: theme.inkMuted,
          tabBarStyle: {
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
            height: 62,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="organizations"
          options={{
            title: 'Organizations',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="business-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="notifications"
          options={{
            title: 'Notifications',
            tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="notifications-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person-circle-outline" size={size} color={color} />
            ),
          }}
        />

        {/* Hidden nested stack group for approval creation and case-file sub-screens */}
        <Tabs.Screen name="approvals" options={{ href: null }} />
      </Tabs>
      <OnboardingGateModal />
    </>
  );
}
