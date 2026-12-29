import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Card,
  PrimaryButton,
  ProgressBar,
  Screen,
  SectionHeader,
  StatCard,
  WeightSparkline,
} from '@/components';
import { useHealthData } from '@/hooks/useHealthData';
import type { HealthProfilePatch } from '@/services/healthApi';
import { colors, neonGlow, radius, spacing, typography } from '@/theme';

type EditField =
  | 'heightCm'
  | 'weightKg'
  | 'bodyFatPercent'
  | 'waistCm'
  | 'weeklyWorkoutTarget'
  | 'workoutReminderAfterDays'
  | 'logWeight';

const fieldLabels: Record<EditField, string> = {
  heightCm: 'Altura (cm)',
  weightKg: 'Peso (kg)',
  bodyFatPercent: '% gordura',
  waistCm: 'Cintura (cm)',
  weeklyWorkoutTarget: 'Meta semanal (treinos)',
  workoutReminderAfterDays: 'Lembrete após (dias parado)',
  logWeight: 'Registrar peso hoje (kg)',
};

function formatBrDate(iso: string) {
  const [year, month, day] = iso.split('-');
  if (!year || !month || !day) {
    return iso;
  }
  return `${day}/${month}/${year}`;
}

function formatRestDays(days: number, lastDate: string | null) {
  if (!lastDate) {
    return { value: '—', hint: 'Nenhum treino registrado' };
  }
  if (days <= 0) {
    return { value: 'Hoje', hint: `Último: ${formatBrDate(lastDate)}` };
  }
  if (days === 1) {
    return { value: '1', hint: `Ontem · ${formatBrDate(lastDate)}` };
  }
  return { value: String(days), hint: `Último: ${formatBrDate(lastDate)}` };
}

function formatActivityDetail(activity: {
  durationMinutes: number;
  distanceKm?: number;
  calories?: number;
}) {
  const parts = [`${activity.durationMinutes} min`];
  if (activity.distanceKm) {
    parts.push(`${activity.distanceKm} km`);
  }
  if (activity.calories) {
    parts.push(`${activity.calories} kcal`);
  }
  return parts.join(' · ');
}

export default function HealthScreen() {
  const {
    activities,
    summary,
    weightHistory,
    loading,
    syncing,
    usesApi,
    patchProfile,
    logWeight,
    syncStrava,
  } = useHealthData();
  const [editField, setEditField] = useState<EditField | null>(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const weekProgress = useMemo(() => {
    if (summary.weeklyTarget <= 0) {
      return 0;
    }
    return (summary.workoutsThisWeek / summary.weeklyTarget) * 100;
  }, [summary.weeklyTarget, summary.workoutsThisWeek]);

  const rest = useMemo(
    () => formatRestDays(summary.daysSinceLastWorkout, summary.lastActivityDate),
    [summary.daysSinceLastWorkout, summary.lastActivityDate],
  );

  const trendLabel = useMemo(() => {
    if (summary.weightTrendDeltaKg == null) {
      return null;
    }
    const delta = summary.weightTrendDeltaKg;
    if (delta === 0) {
      return 'Estável nos últimos 30 dias';
    }
    return delta > 0 ? `+${delta} kg em 30 dias` : `${delta} kg em 30 dias`;
  }, [summary.weightTrendDeltaKg]);

  function openEdit(field: EditField) {
    if (!usesApi) {
      Alert.alert('Saúde', 'Conecte o servidor para editar.');
      return;
    }

    const map: Partial<Record<EditField, number | null | undefined>> = {
      heightCm: summary.heightCm,
      weightKg: summary.weightKg,
      bodyFatPercent: summary.bodyFatPercent,
      waistCm: summary.waistCm,
      weeklyWorkoutTarget: summary.weeklyTarget,
      workoutReminderAfterDays: summary.workoutReminderAfterDays,
      logWeight: summary.weightKg,
    };
    const current = map[field];
    setDraft(current != null ? String(current).replace('.', ',') : '');
    setEditField(field);
  }

  async function confirmEdit() {
    if (!editField) {
      return;
    }

    const value = Number(draft.replace(',', '.'));
    if (!Number.isFinite(value)) {
      Alert.alert('Valor inválido', 'Use apenas números.');
      return;
    }

    setSaving(true);
    try {
      if (editField === 'logWeight') {
        if (value < 20 || value > 400) {
          Alert.alert('Peso inválido', 'Entre 20 e 400 kg.');
          return;
        }
        await logWeight(value);
      } else {
        const patch: HealthProfilePatch = {};
        switch (editField) {
          case 'heightCm':
            if (value < 50 || value > 250) {
              Alert.alert('Altura inválida', 'Entre 50 e 250 cm.');
              return;
            }
            patch.heightCm = value;
            break;
          case 'weightKg':
            if (value < 20 || value > 400) {
              Alert.alert('Peso inválido', 'Entre 20 e 400 kg.');
              return;
            }
            patch.weightKg = value;
            break;
          case 'bodyFatPercent':
            if (value < 1 || value > 70) {
              Alert.alert('Valor inválido', 'Entre 1 e 70%.');
              return;
            }
            patch.bodyFatPercent = value;
            break;
          case 'waistCm':
            if (value < 40 || value > 200) {
              Alert.alert('Valor inválido', 'Entre 40 e 200 cm.');
              return;
            }
            patch.waistCm = value;
            break;
          case 'weeklyWorkoutTarget':
            patch.weeklyWorkoutTarget = Math.round(Math.min(14, Math.max(1, value)));
            break;
          case 'workoutReminderAfterDays':
            patch.workoutReminderAfterDays = Math.round(Math.min(30, Math.max(0, value)));
            break;
          default:
            break;
        }
        await patchProfile(patch);
      }
      setEditField(null);
    } catch (error) {
      Alert.alert('Saúde', error instanceof Error ? error.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSync() {
    if (!usesApi) {
      return;
    }
    try {
      const result = await syncStrava();
      if (result.stravaError) {
        Alert.alert(
          'Atividades',
          `Sync ${result.apiBuild}: ${result.stravaError} (buscou ${result.fetchedFromStrava} no Strava).`,
        );
      } else if (result.imported === 0 && result.updated === 0 && result.skipped === 0) {
        Alert.alert(
          'Atividades',
          `Nada no Strava (${result.apiBuild}). Buscadas: ${result.fetchedFromStrava}. Janela desde ${result.windowStart.slice(0, 10)}.`,
        );
      } else {
        Alert.alert(
          'Atividades',
          `${result.imported} importada(s), ${result.updated} atualizada(s), ${result.skipped} sem mudança. Strava: ${result.fetchedFromStrava} (${result.apiBuild}).`,
        );
      }
    } catch (error) {
      Alert.alert('Atividades', error instanceof Error ? error.message : 'Falha ao sincronizar.');
    }
  }

  return (
    <Screen>
      <SectionHeader title="Saúde" subtitle="Corpo, metas, mês e histórico de treinos." />

      <Card glow="cyan" style={styles.weekCard}>
        <View style={styles.weekHeader}>
          <Text style={styles.weekTitle}>Semana</Text>
          <Pressable onPress={() => openEdit('weeklyWorkoutTarget')}>
            <Text style={styles.weekLink}>Meta: {summary.weeklyTarget} · editar</Text>
          </Pressable>
        </View>
        <Text style={styles.weekNumbers}>
          {summary.workoutsThisWeek}{' '}
          <Text style={styles.weekMeta}>treino(s) registrado(s)</Text>
        </Text>
        <ProgressBar value={weekProgress} />
      </Card>

      <Text style={styles.sectionTitle}>Este mês</Text>
      <View style={styles.grid}>
        <StatCard
          label="Treinos"
          value={String(summary.workoutsThisMonth)}
          hint={summary.topActivityTypeMonth ? `Mais: ${summary.topActivityTypeMonth}` : undefined}
          accent="cyan"
        />
        <StatCard
          label="Km"
          value={summary.totalDistanceKmMonth > 0 ? String(summary.totalDistanceKmMonth) : '—'}
          accent="violet"
        />
        <StatCard
          label="Calorias"
          value={summary.totalCaloriesMonth > 0 ? String(summary.totalCaloriesMonth) : '—'}
          accent="magenta"
        />
        <StatCard label="Dias parado" value={rest.value} hint={rest.hint} accent="magenta" />
      </View>

      <Text style={styles.sectionTitle}>Corpo</Text>
      <View style={styles.grid}>
        <Pressable onPress={() => openEdit('heightCm')}>
          <StatCard
            label="Altura"
            value={summary.heightCm != null ? `${summary.heightCm} cm` : '—'}
            hint="Toque para editar"
            accent="violet"
          />
        </Pressable>
        <Pressable onPress={() => openEdit('logWeight')}>
          <StatCard
            label="Peso"
            value={summary.weightKg != null ? `${summary.weightKg} kg` : '—'}
            hint="Toque para registrar"
            accent="cyan"
          />
        </Pressable>
        <Pressable onPress={() => openEdit('bodyFatPercent')}>
          <StatCard
            label="% gordura"
            value={summary.bodyFatPercent != null ? `${summary.bodyFatPercent}%` : '—'}
            hint="Opcional"
            accent="magenta"
          />
        </Pressable>
        <Pressable onPress={() => openEdit('waistCm')}>
          <StatCard
            label="Cintura"
            value={summary.waistCm != null ? `${summary.waistCm} cm` : '—'}
            hint="Opcional"
            accent="violet"
          />
        </Pressable>
        {summary.bmi != null ? (
          <StatCard label="IMC" value={String(summary.bmi)} accent="cyan" />
        ) : null}
      </View>

      <Card style={styles.weightCard}>
        <Text style={styles.cardTitle}>Histórico de peso</Text>
        {trendLabel ? <Text style={styles.trend}>{trendLabel}</Text> : null}
        <WeightSparkline entries={weightHistory} />
        <PrimaryButton
          label="Registrar peso de hoje"
          variant="magenta"
          onPress={() => openEdit('logWeight')}
        />
      </Card>

      <Card style={styles.reminderCard}>
        <Text style={styles.cardTitle}>Lembrete local</Text>
        <Text style={styles.meta}>
          Aviso no celular se passar vários dias sem treino (0 = desligado).
        </Text>
        <Pressable onPress={() => openEdit('workoutReminderAfterDays')}>
          <Text style={styles.reminderValue}>
            Após {summary.workoutReminderAfterDays} dia(s) · toque para alterar
          </Text>
        </Pressable>
      </Card>

      <View style={styles.syncRow}>
        <PrimaryButton
          label={syncing ? 'Sincronizando...' : 'Buscar atividades conectadas'}
          disabled={syncing || !usesApi}
          onPress={() => void handleSync()}
        />
      </View>

      <Text style={styles.sectionTitle}>Histórico</Text>
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : activities.length === 0 ? (
        <Text style={styles.meta}>
          Nenhuma atividade ainda. Use a Rotina ou busque atividades conectadas.
        </Text>
      ) : (
        <View style={styles.list}>
          {activities.map((activity) => (
            <Card key={activity.id} glow="cyan">
              <View style={styles.activityHeader}>
                <Text style={styles.title}>{activity.name}</Text>
                <Text style={styles.dateBadge}>{formatBrDate(activity.date)}</Text>
              </View>
              <Text style={styles.meta}>{activity.type}</Text>
              <Text style={styles.body}>{formatActivityDetail(activity)}</Text>
            </Card>
          ))}
        </View>
      )}

      <Modal visible={editField !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, neonGlow(colors.neonViolet, 'medium')]}>
            <Text style={styles.modalTitle}>
              {editField ? fieldLabels[editField] : 'Valor'}
            </Text>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.muted}
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <PrimaryButton
                label={saving ? 'Salvando...' : 'Salvar'}
                disabled={saving}
                onPress={() => void confirmEdit()}
              />
              <PrimaryButton
                label="Cancelar"
                variant="magenta"
                disabled={saving}
                onPress={() => setEditField(null)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  weekCard: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  weekTitle: {
    ...typography.caption,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  weekLink: {
    ...typography.caption,
    color: colors.neonMagenta,
    fontWeight: '600',
  },
  weekNumbers: {
    ...typography.heading,
    color: colors.neonCyan,
    fontWeight: '800',
  },
  weekMeta: {
    ...typography.body,
    color: colors.text,
    fontWeight: '500',
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  weightCard: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  reminderCard: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  trend: {
    ...typography.caption,
    color: colors.neonCyan,
  },
  reminderValue: {
    ...typography.body,
    color: colors.neonViolet,
    fontWeight: '600',
  },
  syncRow: {
    marginTop: spacing.lg,
  },
  loading: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  list: {
    gap: spacing.md,
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
  },
  dateBadge: {
    ...typography.caption,
    color: colors.neonCyan,
    fontWeight: '600',
  },
  meta: {
    ...typography.caption,
    color: colors.muted,
    marginTop: spacing.xs,
  },
  body: {
    ...typography.body,
    color: colors.text,
    marginTop: spacing.xs,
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