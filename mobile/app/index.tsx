import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { BrandMark } from '../src/components/BrandMark';
import { useAuthStore } from '../src/store/authStore';
import { type ThemeColors } from '../src/theme/tokens';
import { useThemedStyles } from '../src/theme/useThemedStyles';

export default function EntryScreen() {
  const { styles, colors } = useThemedStyles(createStyles);
  const { isAuthenticated, isRestoring } = useAuthStore();

  if (isRestoring) {
    return (
      <View style={styles.center}>
        <BrandMark />
        <ActivityIndicator style={{ marginTop: 20 }} color={colors.brand} />
        <Text style={styles.caption}>Restoring secure session...</Text>
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(app)/dashboard" />;
  }
  return <Redirect href="/(auth)/login" />;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  caption: {
    marginTop: 10,
    fontSize: 13,
    color: colors.inkSecondary,
  },
});
