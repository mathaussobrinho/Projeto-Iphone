import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, PrimaryButton, Screen, SectionHeader } from '@/components';
import { useSettings } from '@/hooks/useSettings';
import { fetchWorkoutMenuOptions, saveWorkoutMenu } from '@/services/routineApi';
import { colors, radius, spacing, typography } from '@/theme';
import type { WorkoutMenuOption } from '@/types';
import { isValidApiUrl } from '@/utils/apiUrl';

export default function RoutineWorkoutsSettingsScreen() {
  const { apiUrl, isReady } = useSettings();
  const usesApi = isValidApiUrl(apiUrl);
  const [options, setOptions] = useState<WorkoutMenuOption[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    let cancelled = false;

    (async () => {
      if (!usesApi) {
        setLoading(false);
        return;
      }

      try {
        const remote = await fetchWorkoutMenuOptions(apiUrl);
        if (!cancelled) {
          setOptions(remote);
          setSelected(
            remote
              .filter((item) => item.selected)
              .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
              .map((item) => item.workoutType),
          );
        }
      } catch (error) {
        if (!cancelled) {
          Alert.alert(
            'Rotina',
            error instanceof Error ? error.message : 'Falha ao carregar opções.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiUrl, isReady, usesApi]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  function toggle(type: string) {
    setSelected((current) => {
      if (current.some((item) => item.toLowerCase() === type.toLowerCase())) {
        if (current.length <= 1) {
          Alert.alert('Rotina', 'Deixe pelo menos um treino na tela.');
          return current;
        }
        return current.filter((item) => item.toLowerCase() !== type.toLowerCase());
      }

      return [...current, type];
    });
  }

  async function handleSave() {
    if (!usesApi) {
      Alert.alert('Rotina', 'Conecte o servidor para salvar.');
      return;
    }

    setSaving(true);
    try {
      await saveWorkoutMenu(apiUrl, selected);
      router.back();
    } catch (error) {
      Alert.alert(
        'Rotina',
        error instanceof Error ? error.message : 'Não foi possível salvar.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <SectionHeader
        title="Treinos na tela"
        subtitle="Marque o que aparece em Rotina → Hoje. Natação, boxe e o restante ficam aqui."
      />
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : !usesApi ? (
        <Text style={styles.meta}>Configure a API em Ajustes para personalizar.</Text>
      ) : (
        <View style={styles.list}>
          {options.map((option) => {
            const isOn = selectedSet.has(option.workoutType);
            return (
              <Pressable key={option.workoutType} onPress={() => toggle(option.workoutType)}>
                <Card style={isOn ? styles.cardOn : undefined}>
                  <View style={styles.row}>
                    <View style={[styles.checkbox, isOn && styles.checkboxOn]}>
                      {isOn ? <Text style={styles.checkMark}>✓</Text> : null}
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.title}>{option.label}</Text>
                      <Text style={styles.meta}>
                        {option.requiresDistance ? 'Pede km ao marcar' : 'Check-in simples'}
                      </Text>
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}
      <PrimaryButton
        label={saving ? 'Salvando...' : 'Salvar e voltar'}
        disabled={saving || !usesApi || selected.length === 0}
        onPress={() => void handleSave()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  list: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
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
  cardOn: {
    borderColor: colors.neonCyan,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    borderColor: colors.neonCyan,
    backgroundColor: colors.neonCyanDim,
  },
  checkMark: {
    color: colors.neonCyan,
    fontWeight: '700',
  },
});