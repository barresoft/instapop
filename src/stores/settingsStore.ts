import { create } from 'zustand';
import { settingsRepo } from '../db';

interface SettingsState {
  theme: 'light' | 'dark' | 'system';
  language: string;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  isLoading: boolean;

  loadSettings: () => Promise<void>;
  setTheme: (theme: 'light' | 'dark' | 'system') => Promise<void>;
  setLanguage: (language: string) => Promise<void>;
  setHapticsEnabled: (enabled: boolean) => Promise<void>;
  setSoundEnabled: (enabled: boolean) => Promise<void>;
  setVibrationEnabled: (enabled: boolean) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  theme: 'system',
  language: 'es',
  hapticsEnabled: true,
  soundEnabled: true,
  vibrationEnabled: true,
  isLoading: false,

  loadSettings: async () => {
    set({ isLoading: true });
    try {
      const [theme, language, haptics, sound, vibration] = await Promise.all([
        settingsRepo.get('theme'),
        settingsRepo.get('language'),
        settingsRepo.get('hapticsEnabled'),
        settingsRepo.get('soundEnabled'),
        settingsRepo.get('vibrationEnabled'),
      ]);

      set({
        theme: (theme?.value as 'light' | 'dark' | 'system') || 'system',
        language: language?.value || 'es',
        hapticsEnabled: haptics?.value === 'true',
        soundEnabled: sound?.value === 'true',
        vibrationEnabled: vibration?.value === 'true',
        isLoading: false,
      });
    } catch (error) {
      console.error('Error loading settings:', error);
      set({ isLoading: false });
    }
  },

  setTheme: async (theme) => {
    await settingsRepo.set('theme', theme);
    set({ theme });
  },

  setLanguage: async (language) => {
    await settingsRepo.set('language', language);
    set({ language });
  },

  setHapticsEnabled: async (enabled) => {
    await settingsRepo.set('hapticsEnabled', String(enabled));
    set({ hapticsEnabled: enabled });
  },

  setSoundEnabled: async (enabled) => {
    await settingsRepo.set('soundEnabled', String(enabled));
    set({ soundEnabled: enabled });
  },

  setVibrationEnabled: async (enabled) => {
    await settingsRepo.set('vibrationEnabled', String(enabled));
    set({ vibrationEnabled: enabled });
  },
}));