import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { authApi } from '../api/auth';
import { ApiError } from '../api/client';
import { usersApi } from '../api/users';
import { unregisterPushTokenAsync } from '../services/pushNotifications';
import { getSecureTokens, useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { radius, spacing } from '../theme/tokens';
import { parseEventDateKeys } from '../utils/calendarDate';
import { CustomDatePicker } from './CustomDatePicker';

export function OnboardingGateModal() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);
  const theme = useThemeStore((s) => s.colors);

  const [dob, setDob] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [dobSaving, setDobSaving] = useState(false);
  const [dobError, setDobError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  if (!user) return null;

  const needsDob = !user.date_of_birth;
  const needsPassword = !needsDob && user.has_password === false;
  const visible = needsDob || needsPassword;

  if (!visible) return null;

  const handleSignOut = async () => {
    try {
      await unregisterPushTokenAsync();
      const { refreshToken } = await getSecureTokens();
      if (refreshToken) {
        await authApi.logout(refreshToken).catch(() => undefined);
      }
    } finally {
      await clearSession();
      router.replace('/(auth)/login');
    }
  };

  const handleSubmitDob = async () => {
    setDobError(null);
    const keys = parseEventDateKeys(dob);
    const dobIso = keys[0];
    if (!dobIso) {
      setDobError('Please select your Date of Birth.');
      return;
    }
    if (!acceptedTerms) {
      setDobError(
        'You must confirm you are 18+ and agree to the Terms of Service and Privacy Policy.'
      );
      return;
    }
    setDobSaving(true);
    try {
      const res = await usersApi.completeDob(dobIso, acceptedTerms);
      if (res.deleted) {
        Alert.alert('Age Requirement', res.message);
        await clearSession();
        router.replace('/(auth)/login');
        return;
      }
      if (res.user) {
        setUser(res.user);
      }
    } catch (err) {
      setDobError(
        err instanceof ApiError ? err.message : 'Unable to verify date of birth.'
      );
    } finally {
      setDobSaving(false);
    }
  };

  const handleSubmitPassword = async () => {
    setPwError(null);
    if (newPassword.length < 8) {
      setPwError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const updated = await usersApi.setPassword(newPassword);
      setUser(updated);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(
        err instanceof ApiError ? err.message : 'Unable to set password.'
      );
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <ScrollView
          contentContainerStyle={styles.scrollCenter}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            {needsDob ? (
              <>
                <Text style={[styles.title, { color: theme.textPrimary }]}>
                  Complete Your Date of Birth
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Step 1 of 2 — Please enter your date of birth and confirm your consent before proceeding to your workspace.
                </Text>

                {dobError && (
                  <View
                    style={[
                      styles.errorBox,
                      { backgroundColor: theme.dangerBg, borderColor: theme.danger },
                    ]}
                  >
                    <Text style={[styles.errorText, { color: theme.danger }]}>
                      {dobError}
                    </Text>
                  </View>
                )}

                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    Date of Birth
                  </Text>
                  <CustomDatePicker
                    value={dob}
                    onChange={setDob}
                    placeholder="Select your date of birth"
                  />
                </View>

                <Pressable
                  onPress={() => setAcceptedTerms((v) => !v)}
                  style={styles.checkboxRow}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: acceptedTerms }}
                >
                  <Ionicons
                    name={acceptedTerms ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={acceptedTerms ? theme.brand : theme.textMuted}
                  />
                  <Text style={[styles.checkboxText, { color: theme.textSecondary }]}>
                    I am 18+ and I agree to the{' '}
                    <Text
                      onPress={() =>
                        void Linking.openURL('https://www.magicapprovals.in/terms-of-service')
                      }
                      style={[styles.link, { color: theme.brand }]}
                    >
                      Terms of Service
                    </Text>{' '}
                    and{' '}
                    <Text
                      onPress={() =>
                        void Linking.openURL('https://www.magicapprovals.in/privacy-policy')
                      }
                      style={[styles.link, { color: theme.brand }]}
                    >
                      Privacy Policy
                    </Text>
                    .
                  </Text>
                </Pressable>

                <View style={styles.actions}>
                  <Pressable
                    style={[
                      styles.secondaryBtn,
                      { borderColor: theme.border, backgroundColor: theme.surfaceSubtle },
                    ]}
                    disabled={dobSaving}
                    onPress={() => void handleSignOut()}
                  >
                    <Text style={[styles.secondaryText, { color: theme.textSecondary }]}>
                      Sign Out
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.primaryBtn,
                      { backgroundColor: theme.brand, opacity: dobSaving ? 0.65 : 1 },
                    ]}
                    disabled={dobSaving}
                    onPress={() => void handleSubmitDob()}
                  >
                    {dobSaving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryText}>Continue</Text>
                    )}
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <Text style={[styles.title, { color: theme.textPrimary }]}>
                  Set a Password to Continue
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Please set a password for your account so you can also sign in directly with your email and password before proceeding.
                </Text>

                {pwError && (
                  <View
                    style={[
                      styles.errorBox,
                      { backgroundColor: theme.dangerBg, borderColor: theme.danger },
                    ]}
                  >
                    <Text style={[styles.errorText, { color: theme.danger }]}>
                      {pwError}
                    </Text>
                  </View>
                )}

                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    New Password
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        borderColor: theme.border,
                        color: theme.textPrimary,
                        backgroundColor: theme.surfaceSubtle,
                      },
                    ]}
                    secureTextEntry
                    autoCapitalize="none"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="Minimum 8 characters"
                    placeholderTextColor={theme.textMuted}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    Confirm Password
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        borderColor: theme.border,
                        color: theme.textPrimary,
                        backgroundColor: theme.surfaceSubtle,
                      },
                    ]}
                    secureTextEntry
                    autoCapitalize="none"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Re-enter password"
                    placeholderTextColor={theme.textMuted}
                  />
                </View>

                <View style={styles.actions}>
                  <Pressable
                    style={[
                      styles.secondaryBtn,
                      { borderColor: theme.border, backgroundColor: theme.surfaceSubtle },
                    ]}
                    disabled={pwSaving}
                    onPress={() => void handleSignOut()}
                  >
                    <Text style={[styles.secondaryText, { color: theme.textSecondary }]}>
                      Sign Out
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.primaryBtn,
                      { backgroundColor: theme.brand, opacity: pwSaving ? 0.65 : 1 },
                    ]}
                    disabled={pwSaving}
                    onPress={() => void handleSubmitPassword()}
                  >
                    {pwSaving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryText}>Set Password</Text>
                    )}
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing[4],
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing[5],
    gap: spacing[3],
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  errorBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing[3],
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    fontSize: 14,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 4,
  },
  checkboxText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  link: {
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[1],
  },
  secondaryBtn: {
    height: 44,
    paddingHorizontal: spacing[4],
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  primaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
