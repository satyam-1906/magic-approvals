import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../../src/api/auth';
import { ApiError } from '../../src/api/client';
import { usersApi } from '../../src/api/users';
import { getSecureTokens, useAuthStore } from '../../src/store/authStore';
import { colors, radius, spacing } from '../../src/theme/tokens';

export default function PersonalSettingsScreen() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [signingOut, setSigningOut] = useState(false);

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
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Personal Settings</Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Account Profile</Text>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.readonly}>{user?.email ?? '—'}</Text>

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full Name"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.label}>Department</Text>
          <TextInput
            style={styles.input}
            value={department}
            onChangeText={setDepartment}
            placeholder="Department"
            placeholderTextColor={colors.textMuted}
          />

          <Pressable
            style={styles.saveBtn}
            disabled={updateMutation.isPending}
            onPress={() => updateMutation.mutate()}
          >
            {updateMutation.isPending ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.saveBtnText}>Save Profile</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Session</Text>
          <Text style={styles.sessionDesc}>
            Tokens are stored securely in device keychain/keystore via Expo SecureStore.
          </Text>
          <Pressable
            style={styles.logoutBtn}
            disabled={signingOut}
            onPress={() =>
              Alert.alert('Sign Out', 'Revoke this mobile session and return to login?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: handleLogout },
              ])
            }
          >
            {signingOut ? (
              <ActivityIndicator color={colors.danger} />
            ) : (
              <Text style={styles.logoutText}>Sign Out</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: spacing[4], gap: spacing[4] },
  title: { fontSize: 22, fontWeight: '700', color: colors.textPrimary },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[2],
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing[1] },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  readonly: {
    fontSize: 14,
    color: colors.textMuted,
    backgroundColor: colors.surfaceSubtle,
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceSubtle,
  },
  saveBtn: {
    marginTop: spacing[2],
    backgroundColor: colors.brand,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  saveBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  sessionDesc: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  logoutBtn: {
    marginTop: spacing[2],
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.danger,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  logoutText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
});
