import { useState } from 'react';

import { Alert, ScrollView, Switch, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { DayPicker } from '@/modules/alarm/components/DayPicker';
import { TimeStepper } from '@/modules/alarm/components/TimeStepper';
import type { Alarm } from '@/modules/alarm/interfaces/alarm.interface';

interface AlarmFormProps {
  alarm?: Alarm;
  onSubmit: (input: Omit<Alarm, 'id' | 'createdAt'>) => void;
  onRemove?: () => void;
}

export const AlarmForm = ({ alarm, onSubmit, onRemove }: AlarmFormProps) => {
  const [hour, setHour] = useState(alarm?.hour ?? 7);
  const [minute, setMinute] = useState(alarm?.minute ?? 0);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(alarm?.daysOfWeek ?? []);
  const [enabled, setEnabled] = useState(alarm?.enabled ?? true);

  const handleTimeChange = (next: { hour: number; minute: number }) => {
    setHour(next.hour);
    setMinute(next.minute);
  };

  const confirmRemove = () => {
    if (!onRemove) return;

    Alert.alert('Eliminar alarma', 'Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: onRemove },
    ]);
  };

  return (
    <ScrollView>
      <View className="gap-6 p-4">
        <TimeStepper hour={hour} minute={minute} onChange={handleTimeChange} />
        <DayPicker daysOfWeek={daysOfWeek} onChange={setDaysOfWeek} />
        <View className="flex-row items-center justify-between">
          <Text className="text-lg font-semibold">Activa</Text>
          <Switch value={enabled} onValueChange={setEnabled} />
        </View>
        <Button
          title="Guardar"
          disabled={daysOfWeek.length === 0}
          onPress={() => onSubmit({ hour, minute, daysOfWeek, enabled })}
        />
        {onRemove ? <Button title="Eliminar" onPress={confirmRemove} /> : null}
      </View>
    </ScrollView>
  );
};
