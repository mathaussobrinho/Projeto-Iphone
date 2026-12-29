import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Card, PrimaryButton, ProgressBar, Screen, SectionHeader } from '@/components';
import { useRoutineData } from '@/hooks/useRoutineData';
import { colors, neonGlow, radius, spacing, typography } from '@/theme';
import type { DailyWorkoutSlot, Habit } from '@/types';

const HIDDEN_HABIT_NAMES = new Set(['Beber água', 'Treinar']);

function isRoutineHabitVisible(habit: Habit) {
  return !HIDDEN_HABIT_NAMES.has(habit.name);
}

export default function RoutineScreen() {
  const { dailyWorkouts, habits, loading, usesApi, logWorkout, clearWorkout } = useRoutineData();
  const [distanceModal, setDistanceModal] = useState<DailyWorkoutSlot | null>(null);
  const [distanceDraft, setDistanceDraft] = useState('');

  const workoutHabitNames = useMemo(
    () =>
      new Set(
        dailyWorkouts
          .filter((slot) => slot.weeklyTarget != null)
          .map((slot) => slot.label),
      ),
    [dailyWorkouts],
  );

  async function handleWorkoutPress(slot: DailyWorkoutSlot) {
    if (!usesApi) {
      Alert.alert('API offline', 'Conecte o servidor para registrar treinos.');
      return;
    }

    if (slot.completedToday) {
      await clearWorkout(slot.workoutType);
      return;
    }

    if (slot.requiresDistance) {
      setDistanceDraft('');
      setDistanceModal(slot);
      return;
    }

    try {
      await logWorkout(slot.workoutType);
    } catch (error) {
      Alert.alert(
        'Rotina',
        error instanceof Error ? error.message : 'Não foi possível salvar.',
      );
    }
  }

  async function confirmDistance() {
    if (!distanceModal) {
      return;
    }

    const km = Number(distanceDraft.replace(',', '.'));
    if (!Number.isFinite(km) || km <= 0) {
      Alert.alert('Distância', 'Informe os km (ex.: 5 ou 5,2).');
      return;
    }

    setDistanceModal(null);
    try {
      await logWorkout(distanceModal.workoutType, km);
    } catch (error) {
      Alert.alert(
        'Rotina',
        error instanceof Error ? error.message : 'Não foi possível salvar.',
      );
    }
  }

  return (
    <Screen>
      <SectionHeader
        title="Rotina"
        subtitle="Marque o que você fez hoje. Corrida e trilha pedem km; Strava entra em breve."
      />

      <View style={styles.configureRow}>
        <PrimaryButton
          label="Configurar treinos na tela"
          variant="magenta"
          onPress={() => router.push('/routine/workouts')}
        />
      </View>

      <Text style={styles.sectionTitle}>Hoje</Text>
      {loading ? <Text style={styles.meta}>Carregando...</Text> : null}
      <View style={styles.workoutGrid}>
        {dailyWorkouts.map((slot) => (
          <Pressable key={slot.workoutType} onPress={() => void handleWorkoutPress(slot)}>
            <Card
              glow={slot.completedToday ? 'cyan' : 'none'}
              style={
                slot.completedToday
                  ? { ...styles.workoutCard, ...styles.workoutCardDone }
                  : styles.workoutCard
              }>
              <Text style={styles.workoutLabel}>{slot.label}</Text>
              <Text style={styles.workoutStatus}>
                {slot.completedToday
                  ? slot.distanceKm
                    ? `${slot.distanceKm} km`
                    : 'Feito hoje'
                  : 'Toque para marcar'}
              </Text>
              {slot.weeklyTarget != null ? (
                <Text style={styles.meta}>
                  {slot.weeklyDone ?? 0}/{slot.weeklyTarget} na semana
                </Text>
              ) : null}
            </Card>
          </Pressable>
        ))}
      </View>

      <Text style={styles.stravaHint}>
        Com Strava conectado, corridas e trilhas poderão sincronizar sozinhas (próxima etapa).
      </Text>

      <Text style={styles.sectionTitle}>Hábitos</Text>
      <View style={styles.list}>
        {habits
          .filter((habit) => workoutHabitNames.has(habit.name) && isRoutineHabitVisible(habit))
          .map((habit) => (
            <Card key={habit.id} glow={habit.completedToday ? 'none' : 'violet'}>
              <Text style={styles.title}>{habit.name}</Text>
              <Text style={styles.meta}>{habit.frequencyLabel}</Text>
              <ProgressBar value={(habit.weeklyDone / habit.weeklyTarget) * 100} />
              <Text style={styles.meta}>
                {habit.weeklyDone}/{habit.weeklyTarget} nesta semana · sequência {habit.streakDays}{' '}
                dia(s)
              </Text>
            </Card>
          ))}
        {habits
          .filter((habit) => !workoutHabitNames.has(habit.name) && isRoutineHabitVisible(habit))
          .map((habit) => (
            <Card key={habit.id}>
              <Text style={styles.title}>{habit.name}</Text>
              <Text style={styles.meta}>{habit.frequencyLabel}</Text>
            </Card>
          ))}
      </View>

      <Modal visible={distanceModal !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, neonGlow(colors.neonCyan, 'medium')]}>
            <Text style={styles.modalTitle}>{distanceModal?.label} — quantos km?</Text>
            <TextInput
              value={distanceDraft}
              onChangeText={setDistanceDraft}
              keyboardType="decimal-pad"
              placeholder="Ex.: 5,2"
              placeholderTextColor={colors.muted}
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <PrimaryButton label="Salvar" onPress={() => void confirmDistance()} />
              <PrimaryButton
                label="Cancelar"
                variant="magenta"
                onPress={() => setDistanceModal(null)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  configureRow: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  workoutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  workoutCard: {
    width: 158,
    minHeight: 108,
  },
  workoutCardDone: {
    borderColor: colors.neonCyan,
  },
  workoutLabel: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  workoutStatus: {
    ...typography.caption,
    color: colors.neonCyan,
    marginTop: spacing.xs,
  },
  stravaHint: {
    ...typography.caption,
    color: colors.muted,
    marginTop: spacing.md,
    fontStyle: 'italic',
  },
  list: {
    gap: spacing.md,
  },
  title: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  meta: {
    ...typography.caption,
    color: colors.muted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderBright,
  },
  modalTitle: {
    ...typography.heading,
    color: colors.text,
    fontSize: 18,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.text,
    backgroundColor: colors.cardGlass,
  },
  modalActions: {
    gap: spacing.sm,
  },
});