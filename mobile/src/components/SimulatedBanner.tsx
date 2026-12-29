import { StyleSheet, Text, View } from 'react-native';

import { colors, neonGlow, radius, spacing, typography } from '@/theme';

type Props = {
  message: string;
};

export function SimulatedBanner({ message }: Props) {
  return (
    <View style={[styles.banner, neonGlow(colors.warning, 'soft')]}>
      <View style={styles.row}>
        <View style={styles.dot} />
        <Text style={styles.label}>Aviso</Text>
      </View>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: 'rgba(255, 209, 102, 0.08)',
    borderColor: 'rgba(255, 209, 102, 0.45)',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.warning,
  },
  label: {
    ...typography.label,
    color: colors.warning,
  },
  message: {
    ...typography.caption,
    color: colors.text,
    lineHeight: 18,
  },
});