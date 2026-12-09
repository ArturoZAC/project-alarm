import { useEffect } from 'react';

import * as Notifications from 'expo-notifications';

import { syncAlarms } from '@/modules/alarm/alarm.scheduler';
import { useAlarmStore } from '@/modules/alarm/store/alarm.store';

export const useAlarmScheduler = () => {
  useEffect(() => {
    const start = async () => {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      await Notifications.requestPermissionsAsync();
      await syncAlarms(useAlarmStore.getState().alarms);
    };

    start();

    return useAlarmStore.subscribe((state) => {
      void syncAlarms(state.alarms);
    });
  }, []);
};
