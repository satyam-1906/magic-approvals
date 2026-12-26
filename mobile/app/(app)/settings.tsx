import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedSwitch } from '../../src/components/AnimatedSwitch';
import { authApi } from '../../src/api/auth';
import { ApiError } from '../../src/api/client';
import { subscriptionsApi } from '../../src/api/subscriptions';
import { usersApi } from '../../src/api/users';
import { WEB_BILLING_URL, WEB_PRICING_URL } from '../../src/components/UpgradeBanner';
import { unregisterPushTokenAsync } from '../../src/services/pushNotifications';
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
  const [email, setEmail] = useState(user?.email ?? '');
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [checkingDelete, setCheckingDelete] = useState(false);
  const [soloAdminOrgs, setSoloAdminOrgs] = useState<
    Array<{ id: string; name: string; short_code: string }>
  >([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [sigPreviewUri, setSigPreviewUri] = useState<string | null>(null);
  const [sigUploading, setSigUploading] = useState(false);
  const [sigDeleting, setSigDeleting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const [resetFlowStep, setResetFlowStep] = useState<'idle' | 'verify_password' | 'new_passcode'>('idle');
  const [resetAccountPw, setResetAccountPw] = useState('');
  const [resetNewPasscode, setResetNewPasscode] = useState('');
  const [resetConfirmPasscode, setResetConfirmPasscode] = useState('');
  const [resetPasscodeBusy, setResetPasscodeBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user?.has_signature_image) {
      setSigPreviewUri(null);
      return;
    }
    usersApi
      .getSignaturePreviewUri()
      .then((uri) => {
        if (active) setSigPreviewUri(uri);
      })
      .catch(() => {
        if (active) setSigPreviewUri(null);
      });
    return () => {
      active = false;
    };
  }, [user?.has_signature_image]);

  const handlePickAndUploadSignature = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission required', 'Allow photo library access to upload your signature.');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    setSigUploading(true);
    try {
      const updated = await usersApi.uploadSignature(
        asset.uri,
        asset.mimeType || 'image/png',
        asset.fileName || 'signature.png'
      );
      setUser(updated);
      const previewUri = await usersApi.getSignaturePreviewUri(true).catch(() => null);
      setSigPreviewUri(previewUri);
      Alert.alert('Saved', 'Your signature image has been saved.');
    } catch (err) {
      Alert.alert(
        'Upload failed',
        err instanceof ApiError ? err.message : 'Unable to upload signature image.'
      );
    } finally {
      setSigUploading(false);
    }
  };

  const handleDeleteSignature = async () => {
    setSigDeleting(true);
    try {
      const updated = await usersApi.deleteSignature();
      setUser(updated);
      setSigPreviewUri(null);
    } catch (err) {
      Alert.alert(
        'Delete failed',
        err instanceof ApiError ? err.message : 'Unable to delete signature image.'
      );
    } finally {
      setSigDeleting(false);
    }
  };

  const prefsQuery = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: usersApi.getNotificationPreferences,
  });

  const subQuery = useQuery({
    queryKey: ['subscription-me'],
    queryFn: subscriptionsApi.getMe,
  });

  const usageQuery = useQuery({
    queryKey: ['subscription-usage'],
    queryFn: subscriptionsApi.getUsage,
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
    mutationFn: () => {
      const trimmedEmail = email.trim().toLowerCase();
      const emailChanged = Boolean(trimmedEmail && trimmedEmail !== user?.email?.toLowerCase());
      return usersApi.updateMe({
        full_name: fullName.trim(),
        department: department.trim(),
        ...(emailChanged ? { email: trimmedEmail } : {}),
      });
    },
    onSuccess: (updated) => {
      const changed = updated.email !== user?.email;
      setUser(updated);
      setEmail(updated.email);
      Alert.alert(
        'Saved',
        changed
          ? `Profile updated. A 6-digit verification code was sent to ${updated.email}.`
          : 'Your profile has been updated.'
      );
    },
    onError: (err) => {
      Alert.alert('Update failed', err instanceof ApiError ? err.message : 'Unable to save profile.');
    },
  });

  const handleSendOtp = async () => {
    setOtpSending(true);
    try {
      const res = await authApi.sendVerificationOtp();
      Alert.alert('Code Sent', res.message);
    } catch (err) {
      Alert.alert(
        'Failed',
        err instanceof ApiError ? err.message : 'Unable to send verification code.'
      );
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    const clean = otpCode.trim();
    if (!/^\d{6}$/.test(clean)) {
      Alert.alert('Invalid Code', 'Please enter the 6-digit verification code.');
      return;
    }
    setOtpVerifying(true);
    try {
      const updated = await authApi.verifyEmailOtp(clean);
      setUser(updated);
      setOtpCode('');
      Alert.alert('Verified', 'Your email address has been verified.');
    } catch (err) {
      Alert.alert(
        'Verification Failed',
        err instanceof ApiError ? err.message : 'Invalid or expired verification code.'
      );
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (user?.has_password !== false && !currentPassword) {
      Alert.alert('Missing password', 'Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Weak password', 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert('Mismatch', 'New passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const updated =
        user?.has_password === false
          ? await usersApi.setPassword(newPassword)
          : await usersApi.changePassword(currentPassword, newPassword);
      setUser(updated);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      Alert.alert('Saved', 'Your password has been updated.');
    } catch (err) {
      Alert.alert(
        'Update failed',
        err instanceof ApiError ? err.message : 'Unable to update password.'
      );
    } finally {
      setPwSaving(false);
    }
  };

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

  const handleInitiateDeleteAccount = async () => {
    setCheckingDelete(true);
    setSoloAdminOrgs([]);
    try {
      const check = await usersApi.checkDeleteAccount();
      if (!check.can_delete) {
        setSoloAdminOrgs(check.solo_admin_organizations);
        const names = check.solo_admin_organizations.map((o) => o.name).join(', ');
        Alert.alert(
          'Appoint Another Admin First',
          `You are the only admin in: ${names}. Please make another member an admin in those organizations before deleting your account.`
        );
        return;
      }
      if (!check.has_password) {
        Alert.alert(
          'Password Required',
          'Please set a password for your account on the web workspace before confirming account deletion.'
        );
        return;
      }
      setDeletePassword('');
      setShowDeleteModal(true);
    } catch (err) {
      Alert.alert(
        'Check Failed',
        err instanceof ApiError ? err.message : 'Unable to verify account deletion eligibility.'
      );
    } finally {
      setCheckingDelete(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!deletePassword.trim()) {
      Alert.alert('Password Required', 'Please enter your password to confirm.');
      return;
    }
    setDeletingAccount(true);
    try {
      await unregisterPushTokenAsync().catch(() => undefined);
      await usersApi.deleteAccount(deletePassword);
      setShowDeleteModal(false);
      await clearSession();
      router.replace('/(auth)/login');
    } catch (err) {
      Alert.alert(
        'Deletion Failed',
        err instanceof ApiError ? err.message : 'Unable to delete account.'
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>Personal Settings</Text>

        {/* 1. Account Profile */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Account Profile</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: user?.is_email_verified ? theme.success : theme.warning,
              }}
            >
              {user?.is_email_verified ? 'Verified' : 'Verification Required'}
            </Text>
          </View>
          <TextInput
            style={[
              styles.input,
              {
                borderColor: theme.border,
                color: theme.textPrimary,
                backgroundColor: theme.surfaceSubtle,
              },
            ]}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Email Address"
            placeholderTextColor={theme.textMuted}
          />
          <Text style={[styles.switchSub, { color: theme.textMuted }]}>
            Changing your email requires automatic OTP re-verification.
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

          {user && !user.is_email_verified && (
            <View
              style={{
                marginTop: spacing[3],
                padding: spacing[3],
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: theme.border,
                backgroundColor: theme.surfaceSubtle,
                gap: spacing[2],
              }}
            >
              <Text style={[styles.switchLabel, { color: theme.textPrimary }]}>
                Verify Your Email Address
              </Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                Enter the 6-digit OTP sent to {user.email}.
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: theme.border,
                    color: theme.textPrimary,
                    backgroundColor: theme.surface,
                    letterSpacing: 4,
                  },
                ]}
                value={otpCode}
                onChangeText={(t) => setOtpCode(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="6-digit OTP"
                placeholderTextColor={theme.textMuted}
              />
              <View style={{ flexDirection: 'row', gap: spacing[2] }}>
                <Pressable
                  style={[
                    styles.saveBtn,
                    { flex: 1, backgroundColor: theme.brand, opacity: otpVerifying ? 0.6 : 1 },
                  ]}
                  disabled={otpVerifying}
                  onPress={() => void handleVerifyOtp()}
                >
                  {otpVerifying ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>Verify Email</Text>
                  )}
                </Pressable>
                <Pressable
                  style={[
                    styles.saveBtn,
                    {
                      flex: 1,
                      backgroundColor: theme.surface,
                      borderWidth: 1,
                      borderColor: theme.border,
                      opacity: otpSending ? 0.6 : 1,
                    },
                  ]}
                  disabled={otpSending}
                  onPress={() => void handleSendOtp()}
                >
                  {otpSending ? (
                    <ActivityIndicator color={theme.brand} />
                  ) : (
                    <Text style={[styles.saveBtnText, { color: theme.textPrimary }]}>
                      Resend OTP
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* 2. Notification Settings */}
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
                <AnimatedSwitch
                  accessibilityLabel={item.title}
                  value={prefs[item.key]}
                  disabled={prefsMutation.isPending}
                  onValueChange={(val) => prefsMutation.mutate({ [item.key]: val })}
                />
              </View>
            );
          })}
        </View>

        {/* 3. Appearance */}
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
            <AnimatedSwitch
              accessibilityLabel="Dark Mode"
              value={mode === 'dark'}
              onValueChange={(enabled) => setMode(enabled ? 'dark' : 'light')}
            />
          </View>
        </View>

        {/* 4. Signature Image */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Signature Image
          </Text>
          <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
            Recommended dimensions: 3.5 cm × 1.5 cm (PNG or JPEG). Your saved signature appears on exported approval PDFs.
          </Text>

          {user?.has_signature_image ? (
            <View style={{ gap: spacing[3] }}>
              <View
                style={{
                  width: 175,
                  height: 75,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: theme.border,
                  backgroundColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  padding: 4,
                }}
              >
                {sigPreviewUri ? (
                  <Image
                    source={{ uri: sigPreviewUri }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="contain"
                  />
                ) : (
                  <ActivityIndicator color={theme.brand} />
                )}
              </View>
              <View style={{ flexDirection: 'row', gap: spacing[2] }}>
                <Pressable
                  style={[
                    styles.logoutBtn,
                    { flex: 1, borderColor: theme.border, backgroundColor: theme.surfaceSubtle },
                  ]}
                  disabled={sigUploading || sigDeleting}
                  onPress={handlePickAndUploadSignature}
                >
                  {sigUploading ? (
                    <ActivityIndicator color={theme.brand} />
                  ) : (
                    <Text style={{ fontWeight: '600', color: theme.textPrimary }}>Replace</Text>
                  )}
                </Pressable>
                <Pressable
                  style={[
                    styles.logoutBtn,
                    { flex: 1, borderColor: theme.danger, backgroundColor: theme.dangerBg },
                  ]}
                  disabled={sigUploading || sigDeleting}
                  onPress={handleDeleteSignature}
                >
                  {sigDeleting ? (
                    <ActivityIndicator color={theme.danger} />
                  ) : (
                    <Text style={[styles.logoutText, { color: theme.danger }]}>Delete</Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              style={[styles.saveBtn, { backgroundColor: theme.brand }]}
              disabled={sigUploading}
              onPress={handlePickAndUploadSignature}
            >
              {sigUploading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Upload Signature</Text>
              )}
            </Pressable>
          )}
        </View>

        {/* 5. Change / Set Password */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            {user?.has_password === false ? 'Set Password' : 'Change Password'}
          </Text>
          <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
            {user?.has_password === false
              ? 'Set a password so you can sign in directly with your email and password.'
              : 'Update your account password. Use at least 8 characters.'}
          </Text>

          {user?.has_password !== false && (
            <>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Current Password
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
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Enter current password"
                placeholderTextColor={theme.textMuted}
              />
            </>
          )}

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

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Confirm New Password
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
            value={confirmNewPassword}
            onChangeText={setConfirmNewPassword}
            placeholder="Re-enter new password"
            placeholderTextColor={theme.textMuted}
          />

          <Pressable
            style={[
              styles.saveBtn,
              { backgroundColor: theme.brand, opacity: pwSaving ? 0.65 : 1 },
            ]}
            disabled={pwSaving}
            onPress={() => void handleUpdatePassword()}
          >
            {pwSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>
                {user?.has_password === false ? 'Set Password' : 'Update Password'}
              </Text>
            )}
          </Pressable>
        </View>

        {/* 5b. Reviewer Passcode */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Reviewer Passcode
          </Text>
          <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
            Your 6-digit reviewer passcode authorizes approve, reject, and change-request actions across all organizations.
          </Text>

          {resetFlowStep === 'idle' && (
            <Pressable
              style={[
                styles.saveBtn,
                {
                  backgroundColor: theme.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
              onPress={() => {
                setResetFlowStep('verify_password');
                setResetAccountPw('');
                setResetNewPasscode('');
                setResetConfirmPasscode('');
              }}
            >
              <Text style={[styles.saveBtnText, { color: theme.textPrimary }]}>
                Reset Reviewer Passcode
              </Text>
            </Pressable>
          )}

          {resetFlowStep === 'verify_password' && (
            <View style={{ gap: spacing[2] }}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Step 1 of 2 — Enter Account Password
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
                value={resetAccountPw}
                onChangeText={setResetAccountPw}
                placeholder="Account password"
                placeholderTextColor={theme.textMuted}
              />
              <View style={{ flexDirection: 'row', gap: spacing[2] }}>
                <Pressable
                  style={[
                    styles.saveBtn,
                    { flex: 1, backgroundColor: theme.brand, opacity: resetPasscodeBusy ? 0.65 : 1 },
                  ]}
                  disabled={resetPasscodeBusy}
                  onPress={async () => {
                    if (!resetAccountPw) {
                      Alert.alert('Required', 'Please enter your account password.');
                      return;
                    }
                    setResetPasscodeBusy(true);
                    try {
                      await usersApi.verifyPasswordForPasscodeReset(resetAccountPw);
                      setResetFlowStep('new_passcode');
                    } catch (err) {
                      Alert.alert(
                        'Verification Failed',
                        err instanceof ApiError ? err.message : 'Incorrect account password.'
                      );
                    } finally {
                      setResetPasscodeBusy(false);
                    }
                  }}
                >
                  {resetPasscodeBusy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>Verify Password</Text>
                  )}
                </Pressable>
                <Pressable
                  style={[
                    styles.saveBtn,
                    {
                      flex: 1,
                      backgroundColor: theme.surfaceSubtle,
                      borderWidth: 1,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setResetFlowStep('idle')}
                >
                  <Text style={[styles.saveBtnText, { color: theme.textSecondary }]}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          )}

          {resetFlowStep === 'new_passcode' && (
            <View style={{ gap: spacing[2] }}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Step 2 of 2 — Enter New 6-Digit Reviewer Passcode
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: theme.border,
                    color: theme.textPrimary,
                    backgroundColor: theme.surfaceSubtle,
                    letterSpacing: 4,
                  },
                ]}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={6}
                value={resetNewPasscode}
                onChangeText={(t) => setResetNewPasscode(t.replace(/\D/g, '').slice(0, 6))}
                placeholder="New 6-digit passcode"
                placeholderTextColor={theme.textMuted}
              />
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: theme.border,
                    color: theme.textPrimary,
                    backgroundColor: theme.surfaceSubtle,
                    letterSpacing: 4,
                  },
                ]}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={6}
                value={resetConfirmPasscode}
                onChangeText={(t) => setResetConfirmPasscode(t.replace(/\D/g, '').slice(0, 6))}
                placeholder="Confirm 6-digit passcode"
                placeholderTextColor={theme.textMuted}
              />
              <View style={{ flexDirection: 'row', gap: spacing[2] }}>
                <Pressable
                  style={[
                    styles.saveBtn,
                    { flex: 1, backgroundColor: theme.brand, opacity: resetPasscodeBusy ? 0.65 : 1 },
                  ]}
                  disabled={resetPasscodeBusy}
                  onPress={async () => {
                    if (!/^\d{6}$/.test(resetNewPasscode)) {
                      Alert.alert('Invalid Passcode', 'New passcode must be exactly 6 digits.');
                      return;
                    }
                    if (resetNewPasscode !== resetConfirmPasscode) {
                      Alert.alert('Mismatch', 'Passcodes do not match.');
                      return;
                    }
                    setResetPasscodeBusy(true);
                    try {
                      const updated = await usersApi.resetReviewerPasscode(
                        resetAccountPw,
                        resetNewPasscode
                      );
                      setUser(updated);
                      setResetFlowStep('idle');
                      setResetAccountPw('');
                      setResetNewPasscode('');
                      setResetConfirmPasscode('');
                      Alert.alert('Saved', 'Your reviewer passcode has been updated.');
                    } catch (err) {
                      Alert.alert(
                        'Reset Failed',
                        err instanceof ApiError ? err.message : 'Unable to reset reviewer passcode.'
                      );
                    } finally {
                      setResetPasscodeBusy(false);
                    }
                  }}
                >
                  {resetPasscodeBusy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>Save New Passcode</Text>
                  )}
                </Pressable>
                <Pressable
                  style={[
                    styles.saveBtn,
                    {
                      flex: 1,
                      backgroundColor: theme.surfaceSubtle,
                      borderWidth: 1,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setResetFlowStep('idle')}
                >
                  <Text style={[styles.saveBtnText, { color: theme.textSecondary }]}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* 6. Subscription & Upgrade */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Subscription & Upgrade
          </Text>
          {subQuery.isError ? (
            <View style={{ gap: spacing[2] }}>
              <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
                Unable to load your current plan tier right now.
              </Text>
              <Pressable
                style={[styles.saveBtn, { backgroundColor: theme.brand }]}
                onPress={() => void Linking.openURL(WEB_PRICING_URL)}
              >
                <Text style={styles.saveBtnText}>View Pricing & Plans</Text>
              </Pressable>
            </View>
          ) : subQuery.data ? (
            <>
              <Text style={[styles.sessionDesc, { color: theme.textPrimary, fontWeight: '600' }]}>
                {subQuery.data.display_name} Plan · ₹{subQuery.data.price_inr}/month ({subQuery.data.status.replace(/_/g, ' ')})
              </Text>
              {usageQuery.data && (
                <View style={{ gap: 4 }}>
                  <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
                    Organizations Owned: {usageQuery.data.organizations_owned} / {usageQuery.data.organizations_limit}
                  </Text>
                  {usageQuery.data.organizations.slice(0, 3).map((org) => (
                    <Text
                      key={org.organization_id}
                      style={{ fontSize: 12, color: theme.textMuted }}
                    >
                      • {org.short_code}: {org.members_used}/{org.members_limit} members ·{' '}
                      {org.workflows_used}/{org.workflows_limit ?? '∞'} workflows ·{' '}
                      {org.monthly_approvals_used}/{org.monthly_approvals_limit} approvals/mo
                    </Text>
                  ))}
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: spacing[2], marginTop: spacing[1] }}>
                <Pressable
                  style={[styles.saveBtn, { flex: 1, backgroundColor: theme.brand }]}
                  onPress={() => void Linking.openURL(WEB_PRICING_URL)}
                >
                  <Text style={styles.saveBtnText}>
                    {subQuery.data.tier_id === 'institution' ? 'View Pricing' : 'Upgrade Plan'}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.saveBtn,
                    {
                      flex: 1,
                      backgroundColor: theme.surfaceSubtle,
                      borderWidth: 1,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => void Linking.openURL(WEB_BILLING_URL)}
                >
                  <Text style={[styles.saveBtnText, { color: theme.textPrimary }]}>
                    Manage Billing
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={{ gap: 10, paddingVertical: 4 }}>
              <View
                style={{
                  height: 16,
                  width: '62%',
                  borderRadius: 6,
                  backgroundColor: theme.surfaceSubtle,
                }}
              />
              <View
                style={{
                  height: 12,
                  width: '84%',
                  borderRadius: 6,
                  backgroundColor: theme.surfaceSubtle,
                }}
              />
              <View style={{ flexDirection: 'row', gap: spacing[2], marginTop: 4 }}>
                <View
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: radius.md,
                    backgroundColor: theme.surfaceSubtle,
                  }}
                />
                <View
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: radius.md,
                    backgroundColor: theme.surfaceSubtle,
                  }}
                />
              </View>
            </View>
          )}
        </View>

        {/* 7. Legal & Policies */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Legal & Policies
          </Text>
          <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
            Review the terms and privacy practices governing your Magic Approvals account.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[1] }}>
            <Pressable
              style={[
                styles.saveBtn,
                {
                  flexGrow: 1,
                  minWidth: '45%',
                  backgroundColor: theme.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
              onPress={() => void Linking.openURL('https://www.magicapprovals.in/terms-of-service')}
            >
              <Text style={[styles.saveBtnText, { color: theme.textPrimary }]}>
                Terms of Service
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.saveBtn,
                {
                  flexGrow: 1,
                  minWidth: '45%',
                  backgroundColor: theme.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
              onPress={() => void Linking.openURL('https://www.magicapprovals.in/privacy-policy')}
            >
              <Text style={[styles.saveBtnText, { color: theme.textPrimary }]}>
                Privacy Policy
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.saveBtn,
                {
                  flexGrow: 1,
                  minWidth: '45%',
                  backgroundColor: theme.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
              onPress={() => void Linking.openURL('https://www.magicapprovals.in/subscription-policy')}
            >
              <Text style={[styles.saveBtnText, { color: theme.textPrimary }]}>
                Subscription Policy
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.saveBtn,
                {
                  flexGrow: 1,
                  minWidth: '45%',
                  backgroundColor: theme.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
              onPress={() => void Linking.openURL('https://www.magicapprovals.in/refund-policy')}
            >
              <Text style={[styles.saveBtnText, { color: theme.textPrimary }]}>
                Refund Policy
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 8. Session */}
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

        {/* Delete Account */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.danger },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.danger }]}>Delete Account</Text>
          <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
            Immediately anonymise your account, remove your profile picture, and revoke all sessions while preserving verifiable institutional signatures. A restricted legal retention copy is destroyed after 180 days.
          </Text>

          {soloAdminOrgs.length > 0 && (
            <View
              style={{
                borderRadius: radius.md,
                padding: spacing[3],
                backgroundColor: theme.surfaceSubtle,
                borderWidth: 1,
                borderColor: theme.border,
                gap: spacing[1],
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textPrimary }}>
                Appoint another admin first in:
              </Text>
              {soloAdminOrgs.map((org) => (
                <Text key={org.id} style={{ fontSize: 12, color: theme.textSecondary }}>
                  • {org.name} ({org.short_code})
                </Text>
              ))}
            </View>
          )}

          <Pressable
            style={[
              styles.logoutBtn,
              { backgroundColor: theme.dangerBg, borderColor: theme.danger },
            ]}
            disabled={checkingDelete}
            onPress={handleInitiateDeleteAccount}
          >
            {checkingDelete ? (
              <ActivityIndicator color={theme.danger} />
            ) : (
              <Text style={[styles.logoutText, { color: theme.danger }]}>Delete Account</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.55)',
            justifyContent: 'center',
            padding: spacing[4],
          }}
        >
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border, padding: spacing[5] },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.danger }]}>
              Confirm Account Deletion
            </Text>
            <Text style={[styles.sessionDesc, { color: theme.textSecondary }]}>
              Enter your password to confirm. Your account will be anonymised immediately, organization ownership will be transferred, your profile picture and queued emails will be removed, and a restricted legal copy will be purged in 180 days.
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
              value={deletePassword}
              onChangeText={setDeletePassword}
              placeholder="Enter your password"
              placeholderTextColor={theme.textMuted}
              secureTextEntry
            />
            <View style={{ flexDirection: 'row', gap: spacing[2], marginTop: spacing[2] }}>
              <Pressable
                style={[
                  styles.logoutBtn,
                  { flex: 1, borderColor: theme.border, backgroundColor: theme.surfaceSubtle },
                ]}
                disabled={deletingAccount}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={{ fontWeight: '600', color: theme.textPrimary }}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.logoutBtn,
                  { flex: 1, borderColor: theme.danger, backgroundColor: theme.danger },
                ]}
                disabled={deletingAccount}
                onPress={handleConfirmDeleteAccount}
              >
                {deletingAccount ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={{ fontWeight: '600', color: '#FFFFFF' }}>Confirm Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
