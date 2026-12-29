import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';

import { Card, PrimaryButton, Screen } from '@/components';
import { useGoals } from '@/contexts/GoalsContext';
import type { PickedCover } from '@/services/goalCover';
import { colors, radius, spacing, typography } from '@/theme';
import type { GoalCategory } from '@/types';
import { addDaysISO, formatLongDate, goalToDraft, joinISODate, splitISODate, todayISO } from '@/utils/goals';

const categories: GoalCategory[] = [
  'Financeira',
  'Saúde',
  'Atividade física',
  'Profissional',
  'Estudos',
  'Pessoal',
  'Personalizada',
];

function parseAmount(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) {
    return 0;
  }
  if (trimmed.includes(',') && trimmed.includes('.')) {
    return Number(trimmed.replace(/\./g, '').replace(',', '.'));
  }
  if (trimmed.includes(',')) {
    return Number(trimmed.replace(',', '.'));
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(trimmed)) {
    return Number(trimmed.replace(/\./g, ''));
  }
  return Number(trimmed);
}

function displayAmount(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {children}
    </View>
  );
}

export default function GoalFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { goals, addGoal, updateGoal } = useGoals();
  const existing = goals.find((item) => item.id === id);
  const draft = existing ? goalToDraft(existing) : null;
  const initialDate = splitISODate(draft?.endDate ?? addDaysISO(60));
  const moneyByDefault = !draft || draft.unit === 'BRL';
  const [name, setName] = useState(draft?.name ?? '');
  const [description, setDescription] = useState(draft?.description ?? '');
  const [category, setCategory] = useState<GoalCategory>(draft?.category ?? 'Financeira');
  const [money, setMoney] = useState(moneyByDefault);
  const [unit, setUnit] = useState(draft && draft.unit !== 'BRL' ? draft.unit : 'treinos');
  const [target, setTarget] = useState(draft ? displayAmount(draft.targetValue) : '');
  const [current, setCurrent] = useState(draft ? displayAmount(draft.currentValue) : '');
  const [day, setDay] = useState(initialDate.day);
  const [month, setMonth] = useState(initialDate.month);
  const [year, setYear] = useState(initialDate.year);
  const [coverUri, setCoverUri] = useState<string | null>(draft?.coverUri ?? null);
  const [image, setImage] = useState<PickedCover | null>(null);
  const [saving, setSaving] = useState(false);

  const endDate = joinISODate(day, month, year);
  const targetValue = parseAmount(target);
  const currentValue = parseAmount(current);
  const unitLabel = money ? 'BRL' : unit.trim() || 'unidades';

  const pickCover = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Fotos', 'Permita o acesso à galeria para escolher a capa da missão.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    const asset = result.assets?.[0];
    if (result.canceled || !asset) {
      return;
    }
    setImage({ uri: asset.uri, width: asset.width, height: asset.height });
    setCoverUri(asset.uri);
  };

  const save = async () => {
    if (!name.trim()) {
      Alert.alert('Missão', 'Dê um nome para a missão.');
      return;
    }
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      Alert.alert('Missão', money ? 'Informe quanto você quer juntar.' : 'Informe quantos você quer alcançar.');
      return;
    }
    if (!Number.isFinite(currentValue) || currentValue < 0) {
      Alert.alert('Missão', 'Informe quanto você já conquistou. Use 0 se ainda não começou.');
      return;
    }
    if (!endDate) {
      Alert.alert('Missão', 'Confira o dia, o mês e o ano do prazo.');
      return;
    }
    if (!money && !unit.trim()) {
      Alert.alert('Missão', 'Diga o que você está contando. Exemplo: treinos.');
      return;
    }

    const nextDraft = {
      name,
      description,
      category,
      unit: unitLabel,
      targetValue,
      currentValue,
      startDate: draft?.startDate ?? todayISO(),
      endDate,
      coverUri,
    };

    setSaving(true);
    try {
      if (existing) {
        await updateGoal(existing.id, nextDraft, image);
      } else {
        await addGoal(nextDraft, image);
      }
      router.back();
    } catch {
      Alert.alert('Missão', 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Text style={styles.kicker}>{existing ? 'Editar missão' : 'Nova missão'}</Text>
      <Text style={styles.title}>{existing ? name || 'Sua missão' : 'O que você quer alcançar?'}</Text>

      <Card style={styles.block}>
        <Text style={styles.fieldLabel}>Foto da missão</Text>
        <Text style={styles.hint}>Ela aparece no topo e é ajustada para o mesmo quadro em todas as missões.</Text>
        <Pressable onPress={pickCover}>
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={styles.cover} contentFit="cover" />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderTitle}>Escolher foto</Text>
              <Text style={styles.hint}>Galeria do iPhone</Text>
            </View>
          )}
        </Pressable>
        {coverUri ? (
          <Pressable
            onPress={() => {
              setCoverUri(null);
              setImage(null);
            }}>
            <Text style={styles.removePhoto}>Remover foto</Text>
          </Pressable>
        ) : null}
      </Card>

      <Card style={styles.block}>
        <Field label="Nome da missão" hint="Um nome curto, como Comprar o carro.">
          <TextInput value={name} onChangeText={setName} placeholder="Comprar o carro" placeholderTextColor={colors.muted} style={styles.input} />
        </Field>
        <Field label="Por que essa missão importa?">
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Juntar o valor para comprar o carro."
            placeholderTextColor={colors.muted}
            style={[styles.input, styles.multiline]}
            multiline
          />
        </Field>
        <Text style={styles.fieldLabel}>Categoria</Text>
        <View style={styles.chips}>
          {categories.map((item) => (
            <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}>
              <Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={styles.block}>
        <Text style={styles.fieldLabel}>Como medir</Text>
        <View style={styles.measureRow}>
          <Pressable onPress={() => setMoney(true)} style={[styles.measure, money && styles.measureActive]}>
            <Text style={[styles.measureTitle, money && styles.measureTitleActive]}>Dinheiro</Text>
            <Text style={styles.hint}>Reais</Text>
          </Pressable>
          <Pressable onPress={() => setMoney(false)} style={[styles.measure, !money && styles.measureActive]}>
            <Text style={[styles.measureTitle, !money && styles.measureTitleActive]}>Quantidade</Text>
            <Text style={styles.hint}>Treinos, livros...</Text>
          </Pressable>
        </View>
        {money ? null : (
          <Field label="O que você está contando?">
            <TextInput value={unit} onChangeText={setUnit} placeholder="treinos" placeholderTextColor={colors.muted} style={styles.input} />
          </Field>
        )}
        <Field
          label={money ? 'Quanto você quer juntar?' : 'Quantos você quer alcançar?'}
          hint={money ? 'Este é o valor final da missão.' : 'Este é o total da missão.'}>
          <TextInput
            value={target}
            onChangeText={setTarget}
            keyboardType="decimal-pad"
            placeholder={money ? '60000' : '32'}
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
        </Field>
        {Number.isFinite(targetValue) && targetValue > 0 ? (
          <Text style={styles.preview}>Meta: {money ? targetValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : `${targetValue.toLocaleString('pt-BR')} ${unitLabel}`}</Text>
        ) : null}
        <Field
          label={money ? 'Quanto você já tem?' : 'Quantos você já fez?'}
          hint="Se ainda não começou, deixe em branco ou escreva 0.">
          <TextInput
            value={current}
            onChangeText={setCurrent}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
        </Field>
      </Card>

      <Card style={styles.block}>
        <Text style={styles.fieldLabel}>Até quando?</Text>
        <Text style={styles.hint}>Dia, mês e ano do prazo.</Text>
        <View style={styles.dateRow}>
          <View style={styles.datePart}>
            <Text style={styles.dateCaption}>Dia</Text>
            <TextInput value={day} onChangeText={setDay} keyboardType="number-pad" maxLength={2} style={styles.input} />
          </View>
          <View style={styles.datePart}>
            <Text style={styles.dateCaption}>Mês</Text>
            <TextInput value={month} onChangeText={setMonth} keyboardType="number-pad" maxLength={2} style={styles.input} />
          </View>
          <View style={styles.datePartWide}>
            <Text style={styles.dateCaption}>Ano</Text>
            <TextInput value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} style={styles.input} />
          </View>
        </View>
        <Text style={styles.preview}>{endDate ? `Prazo: ${formatLongDate(endDate)}` : 'Essa data não existe. Confira dia e mês.'}</Text>
      </Card>

      <View style={styles.save}>
        <PrimaryButton label={saving ? 'Salvando...' : 'Salvar missão'} onPress={save} disabled={saving} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    ...typography.label,
    color: colors.accent,
  },
  title: {
    ...typography.heading,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  block: {
    marginTop: spacing.md,
  },
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  hint: {
    ...typography.caption,
    color: colors.muted,
  },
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
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  placeholderTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  removePhoto: {
    ...typography.caption,
    color: colors.danger,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    color: colors.text,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
  },
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  chipActive: {
    backgroundColor: colors.accentMuted,
    borderColor: colors.accent,
  },
  chipText: {
    ...typography.caption,
    color: colors.muted,
  },
  chipTextActive: {
    color: colors.text,
  },
  measureRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  measure: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    padding: spacing.md,
    gap: spacing.xs,
  },
  measureActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  measureTitle: {
    ...typography.body,
    color: colors.muted,
    fontWeight: '700',
  },
  measureTitleActive: {
    color: colors.text,
  },
  preview: {
    ...typography.body,
    color: colors.accent,
  },
  dateRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  datePart: {
    flex: 1,
    gap: spacing.xs,
  },
  datePartWide: {
    flex: 1.4,
    gap: spacing.xs,
  },
  dateCaption: {
    ...typography.caption,
    color: colors.muted,
  },
  save: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
});
