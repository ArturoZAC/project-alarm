import { requireNativeModule } from 'expo';

import type { NativeOccurrence } from '@/modules/alarm/interfaces/alarm.interface';

interface AlarmNativeModule {
  scheduleOccurrences: (occurrences: NativeOccurrence[]) => Promise<void>;
  cancelOccurrences: (identifiers: string[]) => Promise<void>;
  cancelTodayOccurrences: () => Promise<void>;
  cancelAllOccurrences: () => Promise<void>;
  stopAlarm: () => void;
  setAlarmSoundEnabled: (enabled: boolean) => void;
  isIgnoringBatteryOptimizations: () => boolean;
  openBatteryOptimizationSettings: () => void;
  openAutostartSettings: () => void;
}

export const AlarmNative = requireNativeModule<AlarmNativeModule>('AlarmNative');

export const isIgnoringBatteryOptimizations = () => AlarmNative.isIgnoringBatteryOptimizations();

export const openBatteryOptimizationSettings = () => AlarmNative.openBatteryOptimizationSettings();

export const openAutostartSettings = () => AlarmNative.openAutostartSettings();
