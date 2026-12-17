import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const logoImg = require('../../assets/logo.png');
const iconImg = require('../../assets/brand-icon.png');

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.row}>
      <Image
        source={compact ? iconImg : logoImg}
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
    borderRadius: 8,
  },
  logo: {
    width: 160,
    height: 38,
  },
});
