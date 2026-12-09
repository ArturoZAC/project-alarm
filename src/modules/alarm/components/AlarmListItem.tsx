import { Switch, Text, TouchableOpacity, View } from 'react-native';

import { formatDays, formatTime } from '@/modules/alarm/alarm.format';
import type { Alarm } from '@/modules/alarm/interfaces/alarm.interface';

interface AlarmListItemProps {
  alarm: Alarm;
  onPress: () => void;
  onToggle: (enabled: boolean) => void;
}

export const AlarmListItem = ({ alarm, onPress, onToggle }: AlarmListItemProps) => (
  <TouchableOpacity
    onPress={onPress}
    className="flex-row items-center justify-between rounded-2xl border border-slate-200 p-4">
    <View className={alarm.enabled ? '' : 'opacity-40'}>
      <Text className="text-4xl font-bold">{formatTime(alarm.hour, alarm.minute)}</Text>
      <Text className="text-sm text-slate-500">{formatDays(alarm.daysOfWeek)}</Text>
    </View>
    <Switch value={alarm.enabled} onValueChange={onToggle} />
  </TouchableOpacity>
);
