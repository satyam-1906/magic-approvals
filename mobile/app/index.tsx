import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { BrandMark } from '../src/components/BrandMark';
import { useAuthStore } from '../src/store/authStore';
import { colors } from '../src/theme/tokens';

export default function EntryScreen() {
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

const styles = StyleSheet.create({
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
