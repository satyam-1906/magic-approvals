import { Stack } from 'expo-router';
import { useThemeStore } from '../../../src/store/themeStore';

export default function ApprovalsLayout() {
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
