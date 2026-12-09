import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { AlarmForm } from '@/modules/alarm/components/AlarmForm';
import type { Alarm } from '@/modules/alarm/interfaces/alarm.interface';
import { useAlarmStore } from '@/modules/alarm/store/alarm.store';

type AlarmInput = Omit<Alarm, 'id' | 'createdAt'>;

const EditAlarm = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const alarm = useAlarmStore((state) => state.alarms.find((item) => item.id === id));
  const addAlarm = useAlarmStore((state) => state.addAlarm);
  const updateAlarm = useAlarmStore((state) => state.updateAlarm);
  const removeAlarm = useAlarmStore((state) => state.removeAlarm);

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleSubmit = (input: AlarmInput) => {
    if (alarm) updateAlarm(alarm.id, input);
    else addAlarm(input);

    back();
  };

  const handleRemove = () => {
    if (!alarm) return;

    removeAlarm(alarm.id);
    back();
  };

  return (
    <View className="flex flex-1 bg-white">
      <Stack.Screen options={{ title: alarm ? 'Editar alarma' : 'Nueva alarma' }} />
      <AlarmForm
        alarm={alarm}
        onSubmit={handleSubmit}
        onRemove={alarm ? handleRemove : undefined}
      />
    </View>
  );
};

export default EditAlarm;
