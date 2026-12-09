import { toLocalDateKey } from '@/modules/alarm/alarm.date';
import { AlarmNative } from '@/modules/alarm/alarm-native';
import { SCHEDULE_HORIZON_DAYS } from '@/modules/alarm/constants/alarm.constants';
import type { Alarm, AlarmOccurrence } from '@/modules/alarm/interfaces/alarm.interface';
import { useAlarmStore } from '@/modules/alarm/store/alarm.store';

const buildIdentifier = (alarmId: string, date: Date) => `${alarmId}@${toLocalDateKey(date)}`;

export const getOccurrences = (alarm: Alarm, from: Date, days: number): AlarmOccurrence[] => {
  const occurrences: AlarmOccurrence[] = [];

  for (let offset = 0; offset < days; offset++) {
    const date = new Date(
      from.getFullYear(),
      from.getMonth(),
      from.getDate() + offset,
      alarm.hour,
      alarm.minute
    );

    if (date <= from) continue;
    if (!alarm.daysOfWeek.includes(date.getDay())) continue;

    occurrences.push({
      alarmId: alarm.id,
      date,
      identifier: buildIdentifier(alarm.id, date),
    });
  }

  return occurrences;
};

export const syncAlarms = async (alarms: Alarm[], lastApprovedOn: string | null) => {
  const occurrences = alarms
    .filter((alarm) => alarm.enabled)
    .flatMap((alarm) => getOccurrences(alarm, new Date(), SCHEDULE_HORIZON_DAYS))
    .filter(({ date }) => toLocalDateKey(date) !== lastApprovedOn)
    .map(({ identifier, alarmId, date }) => ({ identifier, alarmId, triggerAtMs: date.getTime() }));

  await AlarmNative.scheduleOccurrences(occurrences);
};

export const cancelToday = () => AlarmNative.cancelTodayOccurrences();

export const cancelAllAlarms = () => AlarmNative.cancelAllOccurrences();

export const stopAlarm = () => AlarmNative.stopAlarm();

export const setAlarmSoundEnabled = (enabled: boolean) => AlarmNative.setAlarmSoundEnabled(enabled);

export const approveChain = async () => {
  useAlarmStore.getState().markChainApproved();
  await cancelToday();
  stopAlarm();
};
