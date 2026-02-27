import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Language = 'en' | 'fr' | 'es' | 'zh';

const LANGUAGE_STORAGE_KEY = 'language';

interface LocaleState {
  language: Language;
  isLoaded: boolean;
  setLanguage: (language: Language) => Promise<void>;
  loadLanguage: () => Promise<void>;
}

export const useLocaleStore = create<LocaleState>((set) => ({
  language: 'en',
  isLoaded: false,

  setLanguage: async (language: Language) => {
    set({ language });

    // Persist to AsyncStorage
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      console.log('🌐 [LOCALE] Language saved:', language);
    } catch (error) {
      console.error('Failed to save language:', error);
    }
  },

  loadLanguage: async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY) as Language | null;
      const language = savedLanguage || 'en';

      set({ language, isLoaded: true });
      console.log('🌐 [LOCALE] Language loaded:', language);
    } catch (error) {
      console.error('Failed to load language:', error);
      set({ isLoaded: true });
    }
  },
}));

