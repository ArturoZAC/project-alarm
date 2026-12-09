import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { stopAlarm } from '@/modules/alarm/alarm.scheduler';
import { useAlarmStore } from '@/modules/alarm/store/alarm.store';

const formatTime = (hour: number, minute: number) =>
  `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

const Alarm = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const alarm = useAlarmStore((state) => state.alarms.find((item) => item.id === id));

  const handleDismiss = () => {
    stopAlarm();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View className="flex flex-1 bg-white">
      <Stack.Screen options={{ title: 'Alarma', headerShown: false }} />
      <View className="flex flex-1 items-center justify-center gap-8">
        <Text className="text-7xl font-bold">
          {alarm ? formatTime(alarm.hour, alarm.minute) : '--:--'}
        </Text>
        <Button title="Apagar" onPress={handleDismiss} className="w-56" />
      </View>
    </View>
  );
};

export default Alarm;
