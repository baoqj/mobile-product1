import { Appearance } from 'react-native';
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark' | 'auto';

const THEME_STORAGE_KEY = 'themeMode';

interface ThemeState {
  mode: ThemeMode;
  isDark: boolean;
  isLoaded: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  loadTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set) => ({
  mode: 'auto',
  isDark: Appearance.getColorScheme() === 'dark',
  isLoaded: false,

  setThemeMode: async (mode: ThemeMode) => {
    const systemScheme = Appearance.getColorScheme();
    const isDark =
      mode === 'dark' || (mode === 'auto' && systemScheme === 'dark');

    set({ mode, isDark });

    // Persist to AsyncStorage
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      console.log('🎨 [THEME] Theme mode saved:', mode);
    } catch (error) {
      console.error('Failed to save theme mode:', error);
    }
  },

  loadTheme: async () => {
    try {
      const savedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
      const mode = savedMode || 'auto';
      const systemScheme = Appearance.getColorScheme();
      const isDark = mode === 'dark' || (mode === 'auto' && systemScheme === 'dark');

      set({ mode, isDark, isLoaded: true });
      console.log('🎨 [THEME] Theme mode loaded:', mode, 'isDark:', isDark);
    } catch (error) {
      console.error('Failed to load theme mode:', error);
      set({ isLoaded: true });
    }
  },
}));

