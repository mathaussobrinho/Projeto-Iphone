import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { type ColorValue, type StyleProp, type ViewStyle } from 'react-native';

export type AppIconName = {
  ios: string;
  android: string;
  web: string;
};

type Props = {
  name: AppIconName;
  color: ColorValue;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function AppIcon({ name, color, size = 22, style }: Props) {
  return (
    <SymbolView
      name={name as SymbolViewProps['name']}
      tintColor={color}
      size={size}
      style={style}
    />
  );
}
