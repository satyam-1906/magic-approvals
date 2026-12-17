import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../../src/api/auth';
import { ApiError } from '../../src/api/client';
import { notificationsApi } from '../../src/api/notifications';
import { usersApi } from '../../src/api/users';
import {
  getLastPushStatus,
  registerForPushNotificationsAsync,
  unregisterPushTokenAsync,
} from '../../src/services/pushNotifications';
import { getSecureTokens, useAuthStore } from '../../src/store/authStore';
import { useThemeStore } from '../../src/store/themeStore';
import { radius, spacing } from '../../src/theme/tokens';
import type { NotificationPreferences } from '../../src/types/models';

export default function PersonalSettingsScreen() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);

  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const theme = useThemeStore((s) => s.colors);

  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [signingOut, setSigningOut] = useState(false);
  const [pushStatus, setPushStatus] = useState(getLastPushStatus);
  const [checkingPush, setCheckingPush] = useState(false);

  const prefsQuery = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: usersApi.getNotificationPreferences,
  });

  const prefsMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPreferences>) =>
      usersApi.updateNotificationPreferences(patch),
    onSuccess: (updated) => {
      queryClient.setQueryData(['notification-preferences'], updated);
    },
    onError: (err) => {
      Alert.alert(
        'Preferences failed',
        err instanceof ApiError ? err.message : 'Unable to save notification settings.'
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      usersApi.updateMe({
        full_name: fullName.trim(),
        department: department.trim(),
      }),
    onSuccess: (updated) => {
      setUser(updated);
      Alert.alert('Saved', 'Your profile has been updated.');
    },
    onError: (err) => {
      Alert.alert('Update failed', err instanceof ApiError ? err.message : 'Unable to save profile.');
    },
  });

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await unregisterPushTokenAsync();
      const { refreshToken } = await getSecureTokens();
      if (refreshToken) {
        await authApi.logout(refreshToken).catch(() => undefined);
      }
    } finally {
      await clearSession();
      setSigningOut(false);
      router.replace('/(auth)/login');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>Personal Settings</Text>

        {/* Appearance / Dark Mode */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Appearance</Text>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLabel, { color: theme.textPrimary }]}>Dark Mode</Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                Switch between light and dark interface themes.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Dark Mode"
              value={mode === 'dark'}
              onValueChange={(enabled) => setMode(enabled ? 'dark' : 'light')}
            />
          </View>
        </View>

        {/* Fine-Grained Notification Settings */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Notification Settings
          </Text>
          <Text style={[styles.switchSub, { color: theme.textSecondary, marginBottom: 4 }]}>
            Push notifications are delivered only when the app is in the background or closed.
          </Text>
          <View
            style={[
              styles.readonly,
              {
                borderColor: theme.border,
                backgroundColor: theme.surfaceSubtle,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 6,
              },
            ]}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 12,
                color:
                  pushStatus.status === 'registered'
                    ? theme.success
                    : theme.warning,
              }}
            >
              {pushStatus.message}
            </Text>
            <Pressable
              disabled={checkingPush}
              onPress={async () => {
                setCheckingPush(true);
                await registerForPushNotificationsAsync();
                setPushStatus(getLastPushStatus());
                setCheckingPush(false);
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>
                {checkingPush ? 'Checking...' : 'Re-check'}
              </Text>
            </Pressable>
          </View>
          <Pressable
            style={{
              marginBottom: 8,
              paddingVertical: 9,
              paddingHorizontal: 12,
              borderRadius: radius.md,
              backgroundColor: theme.brandSoft,
              alignItems: 'center',
            }}
            onPress={async () => {
              try {
                const res = await notificationsApi.sendTestPush();
                Alert.alert(
                  res.status === 'sent' ? 'Test Push Sent' : 'Push Diagnostic',
                  res.errors?.length
                    ? res.errors.join('\n')
                    : res.detail || 'Delivered to Expo Push API. Minimize the app to see background notifications.'
                );
              } catch (err) {
                Alert.alert(
                  'Test Push Failed',
                  err instanceof ApiError ? err.message : 'Unable to send test push.'
                );
              }
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>
              Send Test Push Notification
            </Text>
          </Pressable>
          {(
            [
              {
                key: 'invitations',
                title: 'New Organization Invitations',
                sub: 'Notify when you are invited to join an organization.',
              },
              {
                key: 'approval_changes',
                title: 'Approval Updates & Changes',
                sub: 'Notify on decisions, cancellations, comments, or edits.',
              },
              {
                key: 'new_approvals',
                title: 'New Approvals Uploaded',
                sub: 'Notify when a new approval request is submitted to you.',
              },
              {
                key: 'biometric_verification',
                title: 'Biometric Verification Requests',
                sub: 'Notify when a web action requires phone verification.',
              },
            ] as const
          ).map((item) => {
            const prefs = prefsQuery.data ?? {
              invitations: true,
              approval_changes: true,
              new_approvals: true,
              biometric_verification: true,
            };
            return (
              <View key={item.key} style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.switchLabel, { color: theme.textPrimary }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                    {item.sub}
                  </Text>
                </View>
                <Switch
                  accessibilityLabel={item.title}
                  value={prefs[item.key]}
                  disabled={prefsMutation.isPending}
                  onValueChange={(val) => prefsMutation.mutate({ [item.key]: val })}
                />
              </View>
            );
          })}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Account Profile</Text>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
          <Text
            style={[
              styles.readonly,
              {
                color: theme.textMuted,
                backgroundColor: theme.surfaceSubtle,
                borderColor: theme.border,
              },
            ]}
          >
            {user?.email ?? '—'}
          </Text>

          <Text style={[styles.label, { color: theme.textSecondary }]}>Full Name</Text>
          <TextInput
            style={[
              styles.input,
              {
                borderColor: theme.border,
                color: theme.textPrimary,
                backgroundColor: theme.surfaceSubtle,
              },
            ]}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full Name"
            placeholderTextColor={theme.textMuted}
          />

          <Text style={[styles.label, { color: theme.textSecondary }]}>Department</Text>
          <TextInput
            style={[
              styles.input,
              {
                borderColor: theme.border,
                color: theme.textPrimary,
                backgroundColor: theme.surfaceSubtle,
              },
            ]}
            value={department}
            onChangeText={setDepartment}
            placeholder="Department"
            placeholderTextColor={theme.textMuted}
          />

          <Pressable
            style={[styles.saveBtn, { backgroundColor: theme.brand }]}
            disabled={updateMutation.isPending}
            onPress={() => updateMutation.mutate()}
          >
            {updateMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>Save Profile</Text>
            )}
          </Pressable>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Session</Text>
          <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
            Tokens are stored securely in device keychain/keystore via Expo SecureStore.
          </Text>
          <Pressable
            style={[
              styles.logoutBtn,
              { backgroundColor: theme.dangerBg, borderColor: theme.danger },
            ]}
            disabled={signingOut}
            onPress={() =>
              Alert.alert('Sign Out', 'Revoke this mobile session and return to login?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: handleLogout },
              ])
            }
          >
            {signingOut ? (
              <ActivityIndicator color={theme.danger} />
            ) : (
              <Text style={[styles.logoutText, { color: theme.danger }]}>Sign Out</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing[4], gap: spacing[4] },
  title: { fontSize: 22, fontWeight: '700' },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[2],
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: spacing[1] },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  switchLabel: { fontSize: 14, fontWeight: '600' },
  switchSub: { fontSize: 12, marginTop: 2 },
  label: { fontSize: 12, fontWeight: '600' },
  readonly: {
    fontSize: 14,
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing[3],
    fontSize: 14,
  },
  saveBtn: {
    marginTop: spacing[2],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  sessionDesc: { fontSize: 13, lineHeight: 19 },
  logoutBtn: {
    marginTop: spacing[2],
    borderWidth: 1,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  logoutText: { fontWeight: '700', fontSize: 14 },
});
