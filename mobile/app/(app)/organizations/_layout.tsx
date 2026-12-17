import { Stack } from 'expo-router';
import { useThemeStore } from '../../../src/store/themeStore';

export default function OrganizationsLayout() {
  const theme = useThemeStore((s) => s.colors);
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.surface },
        headerTintColor: theme.ink,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: theme.canvas },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="[orgId]/index" options={{ headerShown: false }} />
      <Stack.Screen name="[orgId]/approvals" options={{ title: 'Approvals' }} />
      <Stack.Screen name="[orgId]/team" options={{ title: 'Organization Team' }} />
      <Stack.Screen name="[orgId]/metrics" options={{ title: 'Organization Metrics' }} />
      <Stack.Screen name="[orgId]/settings" options={{ title: 'Organization Settings' }} />
    </Stack>
  );
}
