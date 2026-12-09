import { DAYS_OF_WEEK } from '@/modules/alarm/constants/alarm.constants';

export const formatTime = (hour: number, minute: number) =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

export const formatDays = (daysOfWeek: number[]) => {
  if (daysOfWeek.length === DAYS_OF_WEEK.length) return 'Todos los días';

  return DAYS_OF_WEEK.filter((day) => daysOfWeek.includes(day.value))
    .map((day) => day.label.slice(0, 3))
    .join(', ');
};
