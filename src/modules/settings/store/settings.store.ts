import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  DEFAULT_CHALLENGE_SECONDS,
  SETTINGS_STORAGE_KEY,
  SETTINGS_STORAGE_VERSION,
} from '@/modules/settings/constants/settings.constants';
import type {
  SettingsState,
  SettingsStore,
} from '@/modules/settings/interfaces/settings.interface';

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      challengeSeconds: DEFAULT_CHALLENGE_SECONDS,
      setChallengeSeconds: (seconds) => {
        if (!Number.isInteger(seconds) || seconds < 1) return;

        set({ challengeSeconds: seconds });
      },
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: SETTINGS_STORAGE_VERSION,
      storage: createJSONStorage<SettingsState>(() => AsyncStorage),
      partialize: (state) => ({ challengeSeconds: state.challengeSeconds }),
    }
  )
);
