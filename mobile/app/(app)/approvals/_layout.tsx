import { Stack } from 'expo-router';
import { colors } from '../../../src/theme/tokens';

export default function ApprovalsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="create" options={{ headerShown: false }} />
      <Stack.Screen name="[approvalId]/index" options={{ title: 'Approval Case File' }} />
      <Stack.Screen name="[approvalId]/document" options={{ title: 'Approval Documents' }} />
      <Stack.Screen name="[approvalId]/requirements" options={{ title: 'Extracted Requirements' }} />
      <Stack.Screen name="[approvalId]/activity" options={{ title: 'Activity Timeline' }} />
      <Stack.Screen name="[approvalId]/comments" options={{ title: 'Discussion & Comments' }} />
      <Stack.Screen name="[approvalId]/signatures" options={{ title: 'Digital Signatures' }} />
    </Stack>
  );
}
