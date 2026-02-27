import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_STORAGE_KEY = 'appSettings';

interface SettingsState {
  // Visual Effects
  blurEffectEnabled: boolean;
  
  // Loading state
  isLoaded: boolean;
  
  // Actions
  setBlurEffectEnabled: (enabled: boolean) => Promise<void>;
  loadSettings: () => Promise<void>;
}

interface PersistedSettings {
  blurEffectEnabled: boolean;
}

const DEFAULT_SETTINGS: PersistedSettings = {
  blurEffectEnabled: false, // 默认关闭毛玻璃效果
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  blurEffectEnabled: DEFAULT_SETTINGS.blurEffectEnabled,
  isLoaded: false,

  setBlurEffectEnabled: async (enabled: boolean) => {
    set({ blurEffectEnabled: enabled });

    // Persist to AsyncStorage
    try {
      const currentSettings = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      const settings: PersistedSettings = currentSettings 
        ? JSON.parse(currentSettings) 
        : { ...DEFAULT_SETTINGS };
      
      settings.blurEffectEnabled = enabled;
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      console.log('⚙️ [SETTINGS] Blur effect saved:', enabled);
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  },

  loadSettings: async () => {
    try {
      const savedSettings = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      if (savedSettings) {
        const settings: PersistedSettings = JSON.parse(savedSettings);
        set({ 
          blurEffectEnabled: settings.blurEffectEnabled ?? DEFAULT_SETTINGS.blurEffectEnabled,
          isLoaded: true 
        });
        console.log('⚙️ [SETTINGS] Settings loaded:', settings);
      } else {
        set({ isLoaded: true });
        console.log('⚙️ [SETTINGS] No saved settings, using defaults');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
      set({ isLoaded: true });
    }
  },
}));

