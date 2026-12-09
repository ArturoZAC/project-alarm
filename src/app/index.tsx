import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { Button } from '@/components/Button';
import { AlarmListItem } from '@/modules/alarm/components/AlarmListItem';
import type { Alarm } from '@/modules/alarm/interfaces/alarm.interface';
import { useAlarmStore } from '@/modules/alarm/store/alarm.store';

const byTime = (a: Alarm, b: Alarm) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute);

const Home = () => {
  const router = useRouter();
  const alarms = useAlarmStore((state) => state.alarms);
  const setEnabled = useAlarmStore((state) => state.setEnabled);
  const sortedAlarms = [...alarms].sort(byTime);

  const openAlarm = (id: string) => router.push({ pathname: '/edit-alarm', params: { id } });
  const openNewAlarm = () => router.push('/edit-alarm');
  const openSettings = () => router.push('/settings');

  return (
    <View className="flex flex-1 bg-white">
      <Stack.Screen
        options={{
          title: 'Alarmas',
          headerRight: () => (
            <TouchableOpacity onPress={openSettings} className="px-3">
              <Ionicons name="settings-outline" size={24} color="#6366f1" />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView className="flex-1">
        <View className="gap-3 p-4">
          {sortedAlarms.length === 0 ? (
            <Text className="py-10 text-center text-slate-500">Todavía no hay alarmas.</Text>
          ) : (
            sortedAlarms.map((alarm) => (
              <AlarmListItem
                key={alarm.id}
                alarm={alarm}
                onPress={() => openAlarm(alarm.id)}
                onToggle={(enabled) => setEnabled(alarm.id, enabled)}
              />
            ))
          )}
        </View>
      </ScrollView>
      <View className="p-4">
        <Button title="Nueva alarma" onPress={openNewAlarm} />
      </View>
    </View>
  );
};

export default Home;
