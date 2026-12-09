import * as Notifications from 'expo-notifications';

import { ALARM_CHANNEL_ID, SCHEDULE_HORIZON_DAYS } from '@/modules/alarm/constants/alarm.constants';
import type { Alarm, AlarmOccurrence } from '@/modules/alarm/interfaces/alarm.interface';

const pad = (value: number) => value.toString().padStart(2, '0');

const toLocalDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const buildIdentifier = (alarmId: string, date: Date) => `${alarmId}@${toLocalDateKey(date)}`;

const isAlarmNotification = (request: Notifications.NotificationRequest) =>
  request.content.data?.alarmId !== undefined;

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

export const ensureAlarmChannel = async () => {
  await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
    name: 'Alarmas',
    importance: Notifications.AndroidImportance.HIGH,
    // Sin `sound`: hereda el sonido del sistema (`'default'` hace que el nativo loguee error).
  });
};

export const syncAlarms = async (alarms: Alarm[]) => {
  await ensureAlarmChannel();

  const desired = alarms
    .filter((alarm) => alarm.enabled)
    .flatMap((alarm) => getOccurrences(alarm, new Date(), SCHEDULE_HORIZON_DAYS));
  const desiredIds = new Set(desired.map((occurrence) => occurrence.identifier));

  // Cancela lo programado que ya no corresponde (alarma apagada, editada o eliminada).
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((request) => isAlarmNotification(request) && !desiredIds.has(request.identifier))
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier))
  );

  for (const occurrence of desired) {
    await Notifications.scheduleNotificationAsync({
      identifier: occurrence.identifier,
      content: {
        title: 'Alarma',
        body: `${pad(occurrence.date.getHours())}:${pad(occurrence.date.getMinutes())}`,
        sticky: true,
        autoDismiss: false,
        sound: 'default',
        data: { alarmId: occurrence.alarmId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: occurrence.date,
        channelId: ALARM_CHANNEL_ID,
      },
    });
  }
};

export const cancelToday = async () => {
  const todaySuffix = `@${toLocalDateKey(new Date())}`;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  await Promise.all(
    scheduled
      .filter((request) => request.identifier.endsWith(todaySuffix))
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier))
  );
};

export const cancelAllAlarms = async () => {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  await Promise.all(
    scheduled
      .filter(isAlarmNotification)
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier))
  );
};
