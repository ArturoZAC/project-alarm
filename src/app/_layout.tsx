import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAlarmScheduler } from '@/modules/alarm/hooks/useAlarmScheduler';
import { useDeviceSetup } from '@/modules/alarm/hooks/useDeviceSetup';

import './global.css';

const Layout = () => {
  useAlarmScheduler();
  useDeviceSetup();

  return (
    <SafeAreaProvider>
      <Stack />
    </SafeAreaProvider>
  );
};

export default Layout;
