import { requireNativeModule } from 'expo';

import type { NativeOccurrence } from '@/modules/alarm/interfaces/alarm.interface';

interface AlarmNativeModule {
  scheduleOccurrences: (occurrences: NativeOccurrence[]) => Promise<void>;
  cancelOccurrences: (identifiers: string[]) => Promise<void>;
  cancelTodayOccurrences: () => Promise<void>;
  cancelAllOccurrences: () => Promise<void>;
  stopAlarm: () => void;
}

export const AlarmNative = requireNativeModule<AlarmNativeModule>('AlarmNative');
