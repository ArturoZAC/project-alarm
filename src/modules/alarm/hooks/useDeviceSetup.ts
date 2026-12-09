import { useEffect } from 'react';
import { Alert } from 'react-native';

import {
  isIgnoringBatteryOptimizations,
  openBatteryOptimizationSettings,
} from '@/modules/alarm/alarm-native';

export const useDeviceSetup = () => {
  useEffect(() => {
    if (isIgnoringBatteryOptimizations()) return;

    Alert.alert(
      'La alarma necesita batería sin restricciones',
      'HyperOS puede cortar la app. Dejá la batería sin restricciones para que suene.',
      [
        { text: 'Ahora no', style: 'cancel' },
        { text: 'Abrir ajustes', onPress: openBatteryOptimizationSettings },
      ]
    );
  }, []);
};
