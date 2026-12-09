import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAlarmScheduler } from '@/modules/alarm/hooks/useAlarmScheduler';

import './global.css';

const Layout = () => {
  useAlarmScheduler();

  return (
    <SafeAreaProvider>
      <Stack />
    </SafeAreaProvider>
  );
};

export default Layout;
