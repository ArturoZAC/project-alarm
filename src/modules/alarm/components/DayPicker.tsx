import { Text, TouchableOpacity, View } from 'react-native';

import { DAYS_OF_WEEK } from '@/modules/alarm/constants/alarm.constants';

interface DayPickerProps {
  daysOfWeek: number[];
  onChange: (daysOfWeek: number[]) => void;
}

export const DayPicker = ({ daysOfWeek, onChange }: DayPickerProps) => {
  const toggle = (day: number) => {
    if (daysOfWeek.includes(day)) {
      onChange(daysOfWeek.filter((value) => value !== day));
      return;
    }

    onChange([...daysOfWeek, day].sort((a, b) => a - b));
  };

  return (
    <View className="flex-row flex-wrap justify-center gap-2">
      {DAYS_OF_WEEK.map((day) => {
        const isActive = daysOfWeek.includes(day.value);

        return (
          <TouchableOpacity
            key={day.value}
            onPress={() => toggle(day.value)}
            className={`rounded-full border px-3 py-2 ${
              isActive ? 'border-indigo-500 bg-indigo-500' : 'border-slate-300'
            }`}>
            <Text className={isActive ? 'text-white' : 'text-slate-700'}>
              {day.label.slice(0, 3)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};
