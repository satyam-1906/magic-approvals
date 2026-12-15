import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '../theme/tokens';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.row}>
      <Svg width={32} height={32} viewBox="0 0 32 32" fill="none">
        <Rect width={32} height={32} rx={9} fill={colors.brand} />
        <Path
          d="M9.5 16.5L13.75 20.75L22.5 11.5"
          stroke="#FFFFFF"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      {!compact && (
        <View>
          <Text style={styles.title}>Magic Approvals</Text>
          <Text style={styles.sub}>Institutional Thread</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 11,
    color: colors.inkMuted,
  },
});
