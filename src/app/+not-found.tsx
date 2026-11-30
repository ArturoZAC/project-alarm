import { Link, Stack } from 'expo-router';
import { Text, View } from 'react-native';

import { Container } from '@/components/Container';

const NotFoundScreen = () => (
  <View className="flex flex-1 bg-white">
    <Stack.Screen options={{ title: 'Oops!' }} />
    <Container>
      <Text className="text-xl font-bold">{"This screen doesn't exist."}</Text>
      <Link href="/" className="mt-4 pt-4">
        <Text className="text-base text-[#2e78b7]">Go to home screen!</Text>
      </Link>
    </Container>
  </View>
);

export default NotFoundScreen;
