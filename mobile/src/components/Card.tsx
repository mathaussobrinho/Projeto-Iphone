import { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, neonGlow, radius, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  glow?: 'none' | 'cyan' | 'magenta' | 'violet';
};

export function Card({ children, style, glow = 'none' }: Props) {
  const glowStyle =
    glow === 'cyan'
      ? neonGlow(colors.neonCyan, 'soft')
      : glow === 'magenta'
        ? neonGlow(colors.neonMagenta, 'soft')
        : glow === 'violet'
          ? neonGlow(colors.neonViolet, 'soft')
          : null;

  return <View style={[styles.card, glowStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardGlass,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
});