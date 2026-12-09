export interface SettingsState {
  challengeSeconds: number; // segundos por problema del reto
}

export interface SettingsActions {
  setChallengeSeconds: (seconds: number) => void;
}

export type SettingsStore = SettingsState & SettingsActions;
