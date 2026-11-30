import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import './global.css';

const Layout = () => (
  <SafeAreaProvider>
    <Stack />
  </SafeAreaProvider>
);

export default Layout;
