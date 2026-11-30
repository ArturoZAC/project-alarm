import type { ReactNode } from 'react';

import { View } from 'react-native';

interface ContainerProps {
  children: ReactNode;
}

export const Container = ({ children }: ContainerProps) => (
  <View className="p-safe flex flex-1 bg-white">{children}</View>
);
