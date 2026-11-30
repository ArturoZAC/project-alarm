import { Stack } from 'expo-router';
import { Text, View } from 'react-native';

import { Container } from '@/components/Container';

const Home = () => (
  <View className="flex flex-1 bg-white">
    <Stack.Screen options={{ title: 'Home' }} />
    <Container>
      <Text className="text-xl font-bold">project-alarm</Text>
    </Container>
  </View>
);

export default Home;
