import { Stack } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { DeviceSetupPanel } from '@/modules/alarm/components/DeviceSetupPanel';
import { ChallengeSecondsStepper } from '@/modules/settings/components/ChallengeSecondsStepper';
import { useSettingsStore } from '@/modules/settings/store/settings.store';

const Settings = () => {
  const challengeSeconds = useSettingsStore((state) => state.challengeSeconds);
  const setChallengeSeconds = useSettingsStore((state) => state.setChallengeSeconds);

  return (
    <View className="flex flex-1 bg-white">
      <Stack.Screen options={{ title: 'Ajustes' }} />
      <ScrollView>
        <View className="gap-6 p-4">
          <View className="gap-3">
            <Text className="text-lg font-semibold">Reto</Text>
            <Text className="text-slate-600">Segundos por problema (5 a 30).</Text>
            <ChallengeSecondsStepper seconds={challengeSeconds} onChange={setChallengeSeconds} />
          </View>
          <DeviceSetupPanel />
        </View>
      </ScrollView>
    </View>
  );
};

export default Settings;
