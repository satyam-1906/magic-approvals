import { Stack } from 'expo-router';
import { colors } from '../../../src/theme/tokens';

export default function OrganizationsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.canvas },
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
