import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { toLocalDateKey } from '@/modules/alarm/alarm.date';
import {
  ALARM_STORAGE_KEY,
  ALARM_STORAGE_VERSION,
} from '@/modules/alarm/constants/alarm.constants';
import type {
  Alarm,
  AlarmStore,
  AlarmStoreState,
} from '@/modules/alarm/interfaces/alarm.interface';

const HOUR_MAX = 23;
const MINUTE_MAX = 59;
const DAY_MIN = 0;
const DAY_MAX = 6;

const createAlarmId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

const isValidTime = (hour: number, minute: number) =>
  Number.isInteger(hour) &&
  hour >= 0 &&
  hour <= HOUR_MAX &&
  Number.isInteger(minute) &&
  minute >= 0 &&
  minute <= MINUTE_MAX;

const hasValidDays = (daysOfWeek: number[]) =>
  daysOfWeek.length > 0 &&
  daysOfWeek.every((day) => Number.isInteger(day) && day >= DAY_MIN && day <= DAY_MAX);

export const useAlarmStore = create<AlarmStore>()(
  persist(
    (set, get) => ({
      alarms: [],
      lastApprovedOn: null,
      addAlarm: (input) => {
        if (!isValidTime(input.hour, input.minute)) return;
        if (!hasValidDays(input.daysOfWeek)) return;

        const alarm: Alarm = {
          ...input,
          id: createAlarmId(),
          createdAt: Date.now(),
        };
        set((state) => ({ alarms: [...state.alarms, alarm] }));
      },
      updateAlarm: (id, patch) => {
        const current = get().getAlarmById(id);
        if (!current) return;

        const hour = patch.hour ?? current.hour;
        const minute = patch.minute ?? current.minute;
        const daysOfWeek = patch.daysOfWeek ?? current.daysOfWeek;
        if (!isValidTime(hour, minute)) return;
        if (!hasValidDays(daysOfWeek)) return;

        set((state) => ({
          alarms: state.alarms.map((alarm) => (alarm.id === id ? { ...alarm, ...patch } : alarm)),
        }));
      },
      removeAlarm: (id) =>
        set((state) => ({
          alarms: state.alarms.filter((alarm) => alarm.id !== id),
        })),
      setEnabled: (id, enabled) =>
        set((state) => ({
          alarms: state.alarms.map((alarm) => (alarm.id === id ? { ...alarm, enabled } : alarm)),
        })),
      toggleAlarm: (id) =>
        set((state) => ({
          alarms: state.alarms.map((alarm) =>
            alarm.id === id ? { ...alarm, enabled: !alarm.enabled } : alarm
          ),
        })),
      getActiveAlarms: () => get().alarms.filter((alarm) => alarm.enabled),
      getAlarmById: (id) => get().alarms.find((alarm) => alarm.id === id),
      markChainApproved: () => set({ lastApprovedOn: toLocalDateKey(new Date()) }),
    }),
    {
      name: ALARM_STORAGE_KEY,
      version: ALARM_STORAGE_VERSION,
      storage: createJSONStorage<AlarmStoreState>(() => AsyncStorage),
      partialize: (state) => ({ alarms: state.alarms, lastApprovedOn: state.lastApprovedOn }),
    }
  )
);
