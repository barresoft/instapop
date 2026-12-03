import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { configsRepo, presetsRepo } from '../db';
import { StreamConfig, Preset, NewStreamConfig, NewPreset } from '../db/schema';

interface ConfigState {
  // Current config being edited
  currentConfig: StreamConfig | null;
  // All saved presets
  presets: Preset[];
  // Default preset
  defaultPreset: Preset | null;
  // Loading states
  isLoading: boolean;

  // Actions
  loadPresets: () => Promise<void>;
  setCurrentConfig: (config: StreamConfig | null) => void;
  createConfig: (data: NewStreamConfig) => Promise<StreamConfig>;
  updateConfig: (id: string, data: Partial<NewStreamConfig>) => Promise<StreamConfig | null>;
  deleteConfig: (id: string) => Promise<void>;
  saveAsPreset: (name: string, configId: string, makeDefault?: boolean) => Promise<Preset>;
  loadPreset: (presetId: string) => Promise<void>;
  deletePreset: (id: string) => Promise<void>;
  setDefaultPreset: (id: string) => Promise<void>;
}

export const useConfigStore = create<ConfigState>()(
  persist(
    (set, get) => ({
      currentConfig: null,
      presets: [],
      defaultPreset: null,
      isLoading: false,

      loadPresets: async () => {
        set({ isLoading: true });
        try {
          const [presets, defaultPreset] = await Promise.all([
            presetsRepo.getAll(),
            presetsRepo.getDefault(),
          ]);
          set({ presets, defaultPreset, isLoading: false });
        } catch (error) {
          console.error('Error loading presets:', error);
          set({ isLoading: false });
        }
      },

      setCurrentConfig: (config) => set({ currentConfig: config }),

      createConfig: async (data) => {
        const config = await configsRepo.create(data);
        set({ currentConfig: config });
        return config;
      },

      updateConfig: async (id, data) => {
        const config = await configsRepo.update(id, data);
        if (config) set({ currentConfig: config });
        return config;
      },

      deleteConfig: async (id) => {
        await configsRepo.delete(id);
        const { currentConfig } = get();
        if (currentConfig?.id === id) set({ currentConfig: null });
      },

      saveAsPreset: async (name, configId, makeDefault = false) => {
        const preset = await presetsRepo.create({ name, streamConfigId: configId, isDefault: makeDefault });
        if (makeDefault) {
          await presetsRepo.setDefault(preset.id);
          set({ defaultPreset: preset });
        }
        const presets = await presetsRepo.getAll();
        set({ presets });
        return preset;
      },

      loadPreset: async (presetId) => {
        const preset = get().presets.find(p => p.id === presetId);
        if (preset) {
          const config = await configsRepo.getById(preset.streamConfigId);
          if (config) {
            set({ currentConfig: config });
            await presetsRepo.update(presetId, { lastUsedAt: Date.now() });
            get().loadPresets();
          }
        }
      },

      deletePreset: async (id) => {
        await presetsRepo.delete(id);
        const { defaultPreset } = get();
        if (defaultPreset?.id === id) set({ defaultPreset: null });
        get().loadPresets();
      },

      setDefaultPreset: async (id) => {
        await presetsRepo.setDefault(id);
        get().loadPresets();
      },
    }),
    {
      name: 'config-store',
      storage: createJSONStorage(() => ({
        getItem: async (name) => {
          // We don't actually persist to AsyncStorage, just use in-memory
          return null;
        },
        setItem: async () => {},
        removeItem: async () => {},
      })),
      partialize: () => ({}), // Don't persist anything
    }
  )
);