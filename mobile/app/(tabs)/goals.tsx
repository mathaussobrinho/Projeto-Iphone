import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  CompletedGoalRow,
  PrimaryButton,
  QuestCard,
  Screen,
  SectionHeader,
} from '@/components';
import { useGoals } from '@/contexts/GoalsContext';
import { colors, spacing, typography } from '@/theme';

export default function GoalsScreen() {
  const { goals, isReady, refreshGoals } = useGoals();

  useFocusEffect(
    useCallback(() => {
      void refreshGoals();
    }, [refreshGoals]),
  );
  const active = goals.filter((goal) => goal.status !== 'Concluída');
  const completed = goals.filter((goal) => goal.status === 'Concluída');

  return (
    <Screen>
      <Text style={styles.system}>Sistema</Text>
      <SectionHeader title="Missões" subtitle="Ativas e as que você já alcançou." />
      <View style={styles.action}>
        <PrimaryButton label="Nova missão" onPress={() => router.push('/goals/form')} />
      </View>
      {!isReady ? <Text style={styles.empty}>Carregando missões...</Text> : null}
      {isReady ? (
        <>
          <Text style={styles.section}>Missões ativas</Text>
          <View style={[styles.list, styles.listCards]}>
            {active.length === 0 ? (
              <Text style={styles.empty}>Nenhuma missão ativa.</Text>
            ) : (
              active.map((goal) => (
                <Link key={goal.id} href={`/goals/${goal.id}`} asChild>
                  <Pressable>
                    <QuestCard goal={goal} />
                  </Pressable>
                </Link>
              ))
            )}
          </View>
          <Text style={styles.section}>Missões concluídas</Text>
          <View style={styles.list}>
            {completed.length === 0 ? (
              <Text style={styles.empty}>Nenhuma missão concluída ainda.</Text>
            ) : (
              completed.map((goal) => (
                <Link key={goal.id} href={`/goals/${goal.id}`} asChild>
                  <Pressable>
                    <CompletedGoalRow goal={goal} />
                  </Pressable>
                </Link>
              ))
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  system: {
    ...typography.label,
    color: colors.accent,
  },
  action: {
    marginTop: spacing.lg,
  },
  section: {
    ...typography.heading,
    color: colors.text,
    marginTop: spacing.xl,
  },
  list: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  listCards: {
    gap: spacing.md,
  },
  empty: {
    ...typography.body,
    color: colors.muted,
  },
});
