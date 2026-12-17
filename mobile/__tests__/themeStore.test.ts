import * as SecureStore from 'expo-secure-store';
import { useThemeStore } from '../src/store/themeStore';
import { darkColors, lightColors } from '../src/theme/tokens';

describe('useThemeStore dark mode persistence', () => {
  beforeEach(() => {
    (SecureStore as unknown as { __resetMockStore: () => void }).__resetMockStore();
    useThemeStore.setState({ mode: 'light', colors: lightColors });
  });

  it('switches between light and dark mode and persists to SecureStore', async () => {
    useThemeStore.getState().setMode('dark');
    expect(useThemeStore.getState().mode).toBe('dark');
    expect(useThemeStore.getState().colors).toEqual(darkColors);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('ma_theme_mode', 'dark');

    useThemeStore.setState({ mode: 'light', colors: lightColors });
    const restored = await useThemeStore.getState().loadSavedTheme();
    expect(restored).toBe('dark');
    expect(useThemeStore.getState().mode).toBe('dark');
  });
});
