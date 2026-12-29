import { Platform, type ViewStyle } from 'react-native';

import { colors } from './colors';

export function neonGlow(color: string, strength: 'soft' | 'medium' | 'strong' = 'medium'): ViewStyle {
  if (Platform.OS === 'android') {
    return { elevation: strength === 'strong' ? 10 : strength === 'medium' ? 6 : 3 };
  }

  const opacity = strength === 'strong' ? 0.85 : strength === 'medium' ? 0.55 : 0.35;
  const radius = strength === 'strong' ? 18 : strength === 'medium' ? 12 : 8;

  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: opacity,
    shadowRadius: radius,
  };
}

export const glassCard: ViewStyle = {
  backgroundColor: colors.cardGlass,
  borderWidth: 1,
  borderColor: colors.border,
};

export const neonFrame: ViewStyle = {
  borderWidth: 1,
  borderColor: colors.borderBright,
  ...neonGlow(colors.neonCyan, 'soft'),
};