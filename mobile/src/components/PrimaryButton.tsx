import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, neonGlow, radius, spacing, typography } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'cyan' | 'magenta';
};

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  variant = 'cyan',
}: Props) {
  const isCyan = variant === 'cyan';
  const accent = isCyan ? colors.neonCyan : colors.neonMagenta;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: accent, borderColor: accent },
        !disabled && neonGlow(accent, 'medium'),
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Text style={[styles.label, { color: colors.background }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    ...typography.body,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});