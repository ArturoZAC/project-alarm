import { Text, View } from 'react-native';

import { Button } from '@/components/Button';

const HOURS = 24;
const MINUTES = 60;

const wrap = (value: number, max: number) => ((value % max) + max) % max;

interface TimeStepperProps {
  hour: number;
  minute: number;
  onChange: (next: { hour: number; minute: number }) => void;
}

export const TimeStepper = ({ hour, minute, onChange }: TimeStepperProps) => {
  const stepHour = (delta: number) => onChange({ hour: wrap(hour + delta, HOURS), minute });
  const stepMinute = (delta: number) => onChange({ hour, minute: wrap(minute + delta, MINUTES) });

  return (
    <View className="flex-row items-center justify-center gap-4">
      <View className="items-center gap-3">
        <Button title="+" onPress={() => stepHour(1)} className="w-20" />
        <Text className="text-4xl font-bold">{String(hour).padStart(2, '0')}</Text>
        <Button title="-" onPress={() => stepHour(-1)} className="w-20" />
      </View>
      <Text className="text-4xl font-bold">:</Text>
      <View className="items-center gap-3">
        <Button title="+" onPress={() => stepMinute(1)} className="w-20" />
        <Text className="text-4xl font-bold">{String(minute).padStart(2, '0')}</Text>
        <Button title="-" onPress={() => stepMinute(-1)} className="w-20" />
      </View>
    </View>
  );
};
