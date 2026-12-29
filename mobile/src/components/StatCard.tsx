import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, neonGlow, spacing, typography } from '@/theme';

import { Card } from './Card';

type Props = {
  label: string;
  value: string;
  hint?: string;
  accent?: 'cyan' | 'magenta' | 'violet';
  style?: StyleProp<ViewStyle>;
  /** Destaque para valores negativos (ex.: sobra do mês). */
  valueVariant?: 'default' | 'negative';
};

export function StatCard({
  label,
  value,
  hint,
  accent = 'cyan',
  style,
  valueVariant = 'default',
}: Props) {
  const stripe =
    accent === 'magenta'
      ? colors.neonMagenta
      : accent === 'violet'
        ? colors.neonViolet
        : colors.neonCyan;

  const valueColor =
    valueVariant === 'negative' ? colors.neonMagenta : stripe;

  return (
    <Card style={[styles.card, neonGlow(stripe, 'soft'), style]}>
      <View style={[styles.stripe, { backgroundColor: stripe }]} />
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
      <Text style={[styles.value, { color: valueColor }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {hint ? (
        <Text style={styles.hint} numberOfLines={2}>
          {hint}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    minHeight: 112,
    paddingLeft: spacing.lg + 6,
    paddingVertical: spacing.md,
    gap: spacing.xs,
    justifyContent: 'center',
  },
  stripe: {
    position: 'absolute',
    left: spacing.md,
    top: spacing.md,
    bottom: spacing.md,
    width: 3,
    borderRadius: 2,
  },
  label: {
    ...typography.caption,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    fontSize: 11,
  },
  value: {
    ...typography.heading,
    fontWeight: '800',
    fontSize: 22,
  },
  hint: {
    ...typography.caption,
    color: colors.muted,
    fontSize: 11,
    lineHeight: 14,
  },
});