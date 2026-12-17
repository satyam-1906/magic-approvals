import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { darkColors, lightColors, type ThemeColors } from '../theme/tokens';

const THEME_KEY = 'ma_theme_mode';

export type ThemeMode = 'light' | 'dark';

interface ThemeState {
  mode: ThemeMode;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  loadSavedTheme: () => Promise<ThemeMode>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: 'light',
  colors: lightColors,

  setMode: (mode) => {
    set({ mode, colors: mode === 'dark' ? darkColors : lightColors });
    void SecureStore.setItemAsync(THEME_KEY, mode);
  },

  toggleMode: () => {
    const next: ThemeMode = get().mode === 'dark' ? 'light' : 'dark';
    get().setMode(next);
  },

  loadSavedTheme: async () => {
    try {
      const saved = await SecureStore.getItemAsync(THEME_KEY);
      const mode: ThemeMode = saved === 'dark' ? 'dark' : 'light';
      set({ mode, colors: mode === 'dark' ? darkColors : lightColors });
      return mode;
    } catch {
      return 'light';
    }
  },
}));
