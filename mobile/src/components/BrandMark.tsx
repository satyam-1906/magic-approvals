import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const logoImg = require('../../assets/brand-icon.png');

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.row}>
      <Image
        source={logoImg}
        style={compact ? styles.icon : styles.logo}
        resizeMode="contain"
        accessibilityLabel="Magic Approvals"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 34,
    height: 34,
  },
  logo: {
    width: 42,
    height: 42,
  },
});
