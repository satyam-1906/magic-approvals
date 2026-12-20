import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { authApi } from '../../src/api/auth';
import { ApiError } from '../../src/api/client';
import { BrandMark } from '../../src/components/BrandMark';
import { CustomDatePicker } from '../../src/components/CustomDatePicker';
import { useAuthStore } from '../../src/store/authStore';
import { radius, spacing, type ThemeColors } from '../../src/theme/tokens';
import { useThemedStyles } from '../../src/theme/useThemedStyles';
import { calculateAgeFromDateKey, parseEventDateKeys } from '../../src/utils/calendarDate';

const registerSchema = z.object({
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid institutional email'),
  department: z.string().min(1, 'Department or club is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [showPassword, setShowPassword] = useState(false);
  const [dob, setDob] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { full_name: '', email: '', department: '', password: '' },
  });

  const onSubmit = async (values: RegisterForm) => {
    setApiError(null);
    const dobKeys = parseEventDateKeys(dob);
    const dobIso = dobKeys[0];
    if (!dobIso) {
      setApiError('Please select your Date of Birth.');
      return;
    }
    const age = calculateAgeFromDateKey(dobIso);
    if (age === null || age < 18) {
      setApiError('You must be 18 or older to consent.');
      return;
    }
    if (!acceptedTerms) {
      setApiError('You must confirm you are 18+ and agree to the Terms of Service and Privacy Policy.');
      return;
    }
    try {
      const res = await authApi.register({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        department: values.department.trim(),
        password: values.password,
        date_of_birth: dobIso,
        accepted_terms: acceptedTerms,
      });
      await setSession(res.access_token, res.refresh_token, res.user);
      router.replace('/(app)/dashboard');
    } catch (err) {
      setApiError(
        err instanceof ApiError ? err.message : 'Unable to register account.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandWrap}>
            <BrandMark />
          </View>

          <View style={styles.card}>
            <Text style={styles.heading}>Create account</Text>
            <Text style={styles.subtitle}>
              Join your organization and manage approvals securely.
            </Text>

            {apiError && (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Text style={styles.errorText}>{apiError}</Text>
              </View>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>Full Name</Text>
              <Controller
                control={control}
                name="full_name"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Your full name"
                    placeholderTextColor={colors.inkMuted}
                  />
                )}
              />
              {errors.full_name && (
                <Text style={styles.fieldError}>{errors.full_name.message}</Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Institutional Email</Text>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChange}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="name@institute.edu.in"
                    placeholderTextColor={colors.inkMuted}
                  />
                )}
              />
              {errors.email && (
                <Text style={styles.fieldError}>{errors.email.message}</Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Department or Club</Text>
              <Controller
                control={control}
                name="department"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChange}
                    placeholder="e.g., Computer Science"
                    placeholderTextColor={colors.inkMuted}
                  />
                )}
              />
              {errors.department && (
                <Text style={styles.fieldError}>{errors.department.message}</Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Date of Birth</Text>
              <CustomDatePicker
                value={dob}
                onChange={setDob}
                placeholder="Select your date of birth"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordWrap}>
                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      style={[styles.input, { flex: 1, borderWidth: 0 }]}
                      value={value}
                      onChangeText={onChange}
                      secureTextEntry={!showPassword}
                      placeholder="Minimum 8 characters"
                      placeholderTextColor={colors.inkMuted}
                    />
                  )}
                />
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.inkMuted}
                  />
                </Pressable>
              </View>
              {errors.password && (
                <Text style={styles.fieldError}>{errors.password.message}</Text>
              )}
            </View>

            <Pressable
              onPress={() => setAcceptedTerms((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 4 }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: acceptedTerms }}
            >
              <Ionicons
                name={acceptedTerms ? 'checkbox' : 'square-outline'}
                size={20}
                color={acceptedTerms ? colors.brand : colors.inkMuted}
              />
              <Text style={{ flex: 1, fontSize: 12, color: colors.inkSecondary, lineHeight: 18 }}>
                I am 18+ and I agree to the{' '}
                <Text
                  onPress={() => void Linking.openURL('https://www.magicapprovals.in/terms-of-service')}
                  style={{ color: colors.brand, fontWeight: '600', textDecorationLine: 'underline' }}
                >
                  Terms of Service
                </Text>{' '}
                and{' '}
                <Text
                  onPress={() => void Linking.openURL('https://www.magicapprovals.in/privacy-policy')}
                  style={{ color: colors.brand, fontWeight: '600', textDecorationLine: 'underline' }}
                >
                  Privacy Policy
                </Text>
                .
              </Text>
            </Pressable>

            <Pressable
              style={[styles.submitBtn, isSubmitting && { opacity: 0.65 }]}
              onPress={handleSubmit(onSubmit)}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>Create Account</Text>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <Link href="/(auth)/login" style={styles.linkText}>
                Sign In
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  brandWrap: { alignItems: 'center', marginBottom: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    gap: spacing.md,
  },
  heading: { fontSize: 22, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 13, color: colors.inkSecondary },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  errorText: { fontSize: 13, color: colors.danger },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600', color: colors.inkSecondary },
  input: {
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.ink,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    height: 46,
  },
  eyeBtn: { paddingHorizontal: spacing.md, height: '100%', justifyContent: 'center' },
  fieldError: { fontSize: 12, color: colors.danger },
  submitBtn: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  submitText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xs },
  footerText: { fontSize: 13, color: colors.inkSecondary },
  linkText: { fontSize: 13, fontWeight: '600', color: colors.brand },
});
