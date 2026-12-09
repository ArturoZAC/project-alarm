import { useCallback, useState } from 'react';

import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';

import { Button } from '@/components/Button';
import {
  isIgnoringBatteryOptimizations,
  openAutostartSettings,
  openBatteryOptimizationSettings,
} from '@/modules/alarm/alarm-native';

export const DeviceSetupPanel = () => {
  const [isExempt, setIsExempt] = useState(isIgnoringBatteryOptimizations);

  useFocusEffect(
    useCallback(() => {
      setIsExempt(isIgnoringBatteryOptimizations());
    }, [])
  );

  return (
    <View className="gap-3">
      <Text className="text-lg font-semibold">Sistema</Text>
      <Text className="text-slate-600">
        {isExempt ? 'Batería sin restricciones: activa.' : 'Batería sin restricciones: pendiente.'}
      </Text>
      <Button title="Abrir ajustes de batería" onPress={openBatteryOptimizationSettings} />
      <Button title="Abrir autostart" onPress={openAutostartSettings} />
    </View>
  );
};
