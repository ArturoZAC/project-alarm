export const ALARM_STORAGE_KEY = 'alarm-store';
export const ALARM_STORAGE_VERSION = 1;

export const ALARM_CHANNEL_ID = 'alarms';
export const SCHEDULE_HORIZON_DAYS = 7;

export const DAYS_OF_WEEK = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
] as const;
