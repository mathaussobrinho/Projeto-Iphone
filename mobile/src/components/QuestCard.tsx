import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/ProgressBar';
import { colors, neonGlow, radius, spacing, typography } from '@/theme';
import type { Goal } from '@/types';
import { formatGoalValue } from '@/utils/goals';

type Props = {
  goal: Goal;
};

export function QuestCard({ goal }: Props) {
  const active = goal.status !== 'Concluída';

  return (
    <View style={[styles.card, active && neonGlow(colors.neonViolet, 'soft')]}>
      {goal.coverUri ? (
        <Image source={{ uri: goal.coverUri }} style={styles.cover} contentFit="cover" />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>Missão</Text>
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.category}>{goal.category}</Text>
        <Text style={styles.name}>{goal.name}</Text>
        <Text style={styles.description}>{goal.description}</Text>
        <ProgressBar value={goal.percentComplete} />
        <View style={styles.row}>
          <Text style={styles.meta}>{goal.percentComplete}%</Text>
          <Text style={[styles.meta, goal.status === 'Concluída' && styles.done]}>{goal.status}</Text>
        </View>
        <Text style={styles.meta}>
          {formatGoalValue(goal.currentValue, goal.unit)} de {formatGoalValue(goal.targetValue, goal.unit)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardGlass,
    borderColor: colors.borderBright,
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: colors.surface,
  },
  placeholder: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  placeholderText: {
    ...typography.label,
    color: colors.neonViolet,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  category: {
    ...typography.label,
    color: colors.neonCyan,
  },
  name: {
    ...typography.heading,
    color: colors.text,
  },
  description: {
    ...typography.body,
    color: colors.muted,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  meta: {
    ...typography.caption,
    color: colors.muted,
  },
  done: {
    color: colors.success,
  },
});