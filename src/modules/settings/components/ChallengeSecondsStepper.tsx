import { Text, View } from 'react-native';

import { Button } from '@/components/Button';
import {
  MAX_CHALLENGE_SECONDS,
  MIN_CHALLENGE_SECONDS,
} from '@/modules/settings/constants/settings.constants';

const STEP = 5;

interface ChallengeSecondsStepperProps {
  seconds: number;
  onChange: (seconds: number) => void;
}

export const ChallengeSecondsStepper = ({ seconds, onChange }: ChallengeSecondsStepperProps) => {
  const step = (delta: number) =>
    onChange(Math.min(MAX_CHALLENGE_SECONDS, Math.max(MIN_CHALLENGE_SECONDS, seconds + delta)));

  return (
    <View className="flex-row items-center justify-between">
      <Button title="-" onPress={() => step(-STEP)} className="w-20" />
      <Text className="text-2xl font-bold">{seconds}s</Text>
      <Button title="+" onPress={() => step(STEP)} className="w-20" />
    </View>
  );
};
