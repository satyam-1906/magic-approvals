import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../../src/api/auth';
import { radius, spacing, type ThemeColors } from '../../src/theme/tokens';
import { useThemedStyles } from '../../src/theme/useThemedStyles';

export default function ResetPasswordScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { token: initialToken } = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(initialToken ?? '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!token.trim() || password.length < 8) {
      setError('Provide a valid token and a password of at least 8 characters.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.resetPassword(token.trim(), password);
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.card}>
        <Text style={styles.heading}>Set New Password</Text>
        {message && (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{message}</Text>
          </View>
        )}
        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        <TextInput
          style={styles.input}
          value={token}
          onChangeText={setToken}
          placeholder="Reset token"
          placeholderTextColor={colors.inkMuted}
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="New password (min 8 chars)"
          placeholderTextColor={colors.inkMuted}
        />
        <Pressable style={styles.btn} onPress={handleSubmit} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.btnText}>Update Password</Text>
          )}
        </Pressable>
        <Link href="/(auth)/login" style={styles.link}>
          Return to Sign In
        </Link>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  heading: { fontSize: 20, fontWeight: '700', color: colors.ink },
  input: {
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.ink,
  },
  btn: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  link: { fontSize: 13, fontWeight: '600', color: colors.brand, textAlign: 'center' },
  successBox: { backgroundColor: colors.successSoft, borderRadius: radius.md, padding: spacing.md },
  successText: { fontSize: 13, color: colors.success },
  errorBox: { backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: spacing.md },
  errorText: { fontSize: 13, color: colors.danger },
});
