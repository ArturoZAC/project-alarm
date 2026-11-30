import { Text, TouchableOpacity, type TouchableOpacityProps } from 'react-native';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
}

export const Button = ({ title, className, ...touchableProps }: ButtonProps) => (
  <TouchableOpacity
    {...touchableProps}
    className={`items-center rounded-[28px] bg-indigo-500 p-4 shadow-md ${className ?? ''}`}>
    <Text className="text-center text-lg font-semibold text-white">{title}</Text>
  </TouchableOpacity>
);
