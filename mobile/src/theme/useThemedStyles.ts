import { useMemo } from 'react';
import type { StyleSheet } from 'react-native';
import { useThemeStore } from '../store/themeStore';
import type { ThemeColors } from './tokens';

export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(
  factory: (colors: ThemeColors) => T
): { styles: T; colors: ThemeColors } {
  const colors = useThemeStore((s) => s.colors);
  const styles = useMemo(() => factory(colors), [colors, factory]);
  return { styles, colors };
}
