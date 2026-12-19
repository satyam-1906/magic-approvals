import { Stack } from 'expo-router';
import { useThemeStore } from '../../../src/store/themeStore';

export default function OrganizationsLayout() {
  const theme = useThemeStore((s) => s.colors);
  return (
    <Stack
      screenOptions={{
        animation: 'slide_from_right',
        animationDuration: 220,
        headerStyle: { backgroundColor: theme.surface },
        headerTintColor: theme.ink,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: theme.canvas },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="[orgId]/index" options={{ headerShown: false }} />
      <Stack.Screen name="[orgId]/approvals" options={{ headerShown: false }} />
      <Stack.Screen name="[orgId]/calendar" options={{ headerShown: false }} />
      <Stack.Screen name="[orgId]/team" options={{ title: 'Organization Team' }} />
      <Stack.Screen name="[orgId]/metrics" options={{ title: 'Organization Metrics' }} />
      <Stack.Screen name="[orgId]/settings" options={{ title: 'Organization Settings' }} />
    </Stack>
  );
}
