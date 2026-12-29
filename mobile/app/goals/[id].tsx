import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';

import { Card, PrimaryButton, ProgressBar, Screen, StatCard } from '@/components';
import { useGoals } from '@/contexts/GoalsContext';
import { colors, radius, spacing, typography } from '@/theme';
import { formatGoalValue, formatLongDate, goalToDraft } from '@/utils/goals';

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { goals, updateGoal, removeGoal } = useGoals();
  const goal = goals.find((item) => item.id === id);
  const [progress, setProgress] = useState('');

  if (!goal) {
    return (
      <Screen>
        <Text style={styles.body}>Esta missão não existe.</Text>
      </Screen>
    );
  }

  const saveProgress = () => {
    const currentValue = Number(progress.replace(',', '.'));
    if (!Number.isFinite(currentValue) || currentValue < 0) {
      Alert.alert('Progresso', 'Informe um número válido.');
      return;
    }
    const draft = goalToDraft(goal);
    updateGoal(goal.id, { ...draft, currentValue }).catch(() => {
      Alert.alert('Progresso', 'Não foi possível salvar o progresso.');
    });
    setProgress('');
  };

  const markComplete = () => {
    const draft = goalToDraft(goal);
    updateGoal(goal.id, { ...draft, currentValue: goal.targetValue }).catch(() => {
      Alert.alert('Missão', 'Não foi possível concluir a missão.');
    });
  };

  const confirmRemove = () => {
    Alert.alert('Remover missão', `Remover "${goal.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          removeGoal(goal.id)
            .then(() => router.back())
            .catch(() => Alert.alert('Missão', 'Não foi possível remover.'));
        },
      },
    ]);
  };

  return (
    <Screen>
      {goal.coverUri ? (
        <Image source={{ uri: goal.coverUri }} style={styles.cover} contentFit="cover" />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.meta}>Sem foto</Text>
        </View>
      )}
      <Text style={styles.category}>{goal.category}</Text>
      <Text style={styles.title}>{goal.name}</Text>
      <Text style={styles.body}>{goal.description}</Text>
      <Card style={styles.block}>
        <ProgressBar value={goal.percentComplete} />
        <Text style={styles.body}>
          {formatGoalValue(goal.currentValue, goal.unit)} de {formatGoalValue(goal.targetValue, goal.unit)}
        </Text>
        <Text style={styles.meta}>Status: {goal.status}</Text>
      </Card>
      <View style={styles.grid}>
        <StatCard label="Restante" value={formatGoalValue(goal.remainingValue, goal.unit)} />
        <StatCard label="Dias restantes" value={String(goal.daysRemaining)} />
        <StatCard label="Média diária" value={formatGoalValue(goal.dailyNeeded, goal.unit)} />
        <StatCard label="Média semanal" value={formatGoalValue(goal.weeklyNeeded, goal.unit)} />
      </View>
      <Card style={styles.block}>
        <Text style={styles.question}>
          {goal.unit === 'BRL' ? 'Quanto você já tem agora?' : 'Quantos você já fez agora?'}
        </Text>
        <Text style={styles.meta}>
          O total atual é {formatGoalValue(goal.currentValue, goal.unit)}. Escreva o novo total, não só o que entrou hoje.
        </Text>
        <TextInput
          value={progress}
          onChangeText={setProgress}
          keyboardType="decimal-pad"
          placeholder={goal.unit === 'BRL' ? 'Ex.: 20000' : 'Ex.: 12'}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        <PrimaryButton label="Salvar novo total" onPress={saveProgress} />
      </Card>
      <View style={styles.actions}>
        {goal.status !== 'Concluída' ? (
          <PrimaryButton label="Marcar como alcançada" onPress={markComplete} />
        ) : null}
        <Link href={{ pathname: '/goals/form', params: { id: goal.id } }} asChild>
          <Pressable>
            <View style={styles.secondary}>
              <Text style={styles.secondaryLabel}>Editar missão</Text>
            </View>
          </Pressable>
        </Link>
        <Pressable onPress={confirmRemove} style={styles.danger}>
          <Text style={styles.dangerLabel}>Remover missão</Text>
        </Pressable>
        <Text style={styles.meta}>Prazo: {formatLongDate(goal.endDate)}</Text>
        <Text style={styles.meta}>Conclusão estimada: {formatLongDate(goal.projectedCompletion)}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  placeholder: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  category: {
    ...typography.label,
    color: colors.accent,
    marginTop: spacing.lg,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  body: {
    ...typography.body,
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    color: colors.muted,
  },
  label: {
    ...typography.label,
    color: colors.accent,
  },
  question: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  block: {
    marginTop: spacing.lg,
  },
  grid: {
    marginTop: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  secondaryLabel: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  danger: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  dangerLabel: {
    ...typography.body,
    color: colors.danger,
    fontWeight: '700',
  },
});
