import { useState } from 'react';

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { approveChain, setAlarmSoundEnabled } from '@/modules/alarm/alarm.scheduler';
import { useAlarmStore } from '@/modules/alarm/store/alarm.store';
import { ChallengePanel } from '@/modules/challenge/components/ChallengePanel';

const formatTime = (hour: number, minute: number) =>
  `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

const Alarm = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const alarm = useAlarmStore((state) => state.alarms.find((item) => item.id === id));
  const [isChallenging, setIsChallenging] = useState(false);

  const handleSolved = () => {
    void approveChain();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View className="flex flex-1 bg-white">
      <Stack.Screen options={{ title: 'Alarma', headerShown: false }} />
      {isChallenging ? (
        <ChallengePanel
          onSolved={handleSolved}
          onEscaped={() => setIsChallenging(false)}
          onSoundChange={setAlarmSoundEnabled}
        />
      ) : (
        <View className="flex flex-1 items-center justify-center gap-8">
          <Text className="text-7xl font-bold">
            {alarm ? formatTime(alarm.hour, alarm.minute) : '--:--'}
          </Text>
          <Button title="Apagar" onPress={() => setIsChallenging(true)} className="w-56" />
        </View>
      )}
    </View>
  );
};

export default Alarm;
