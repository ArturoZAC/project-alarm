export interface Alarm {
  id: string;
  hour: number; // 0-23
  minute: number; // 0-59
  daysOfWeek: number[]; // 0=Domingo ... 6=Sábado; al menos uno
  enabled: boolean;
  createdAt: number; // epoch ms
}

export interface AlarmStoreState {
  alarms: Alarm[];
  lastApprovedOn: string | null; // 'YYYY-MM-DD' local; null = nunca aprobado
}

export interface AlarmOccurrence {
  alarmId: string;
  date: Date;
  identifier: string; // `${alarmId}@YYYY-MM-DD` en hora local
}

export interface NativeOccurrence {
  identifier: string; // `${alarmId}@YYYY-MM-DD` en hora local
  alarmId: string;
  triggerAtMs: number; // epoch ms
}

export interface AlarmStoreActions {
  addAlarm: (input: Omit<Alarm, 'id' | 'createdAt'>) => void;
  updateAlarm: (id: string, patch: Partial<Omit<Alarm, 'id'>>) => void;
  removeAlarm: (id: string) => void;
  setEnabled: (id: string, enabled: boolean) => void;
  toggleAlarm: (id: string) => void;
  getActiveAlarms: () => Alarm[];
  getAlarmById: (id: string) => Alarm | undefined;
  markChainApproved: () => void;
}

export type AlarmStore = AlarmStoreState & AlarmStoreActions;
