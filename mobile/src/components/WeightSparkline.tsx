import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';

type Point = {
  date: string;
  weightKg: number;
};

type Props = {
  entries: Point[];
};

export function WeightSparkline({ entries }: Props) {
  if (entries.length === 0) {
    return <Text style={styles.empty}>Registre o peso para ver a tendência.</Text>;
  }

  const weights = entries.map((entry) => entry.weightKg);
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const range = max - min || 1;
  const slice = entries.length > 24 ? entries.slice(-24) : entries;

  return (
    <View style={styles.wrap}>
      <View style={styles.chart}>
        {slice.map((entry) => {
          const height = ((entry.weightKg - min) / range) * 36 + 8;
          return (
            <View key={entry.date} style={styles.barSlot}>
              <View style={[styles.bar, { height }]} />
            </View>
          );
        })}
      </View>
      <Text style={styles.legend}>
        {slice[0]?.weightKg} kg → {slice[slice.length - 1]?.weightKg} kg
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 48,
    gap: 3,
  },
  barSlot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bar: {
    backgroundColor: colors.neonViolet,
    borderRadius: radius.sm,
    minHeight: 4,
    opacity: 0.9,
  },
  legend: {
    ...typography.caption,
    color: colors.muted,
  },
  empty: {
    ...typography.caption,
    color: colors.muted,
    fontStyle: 'italic',
  },
});