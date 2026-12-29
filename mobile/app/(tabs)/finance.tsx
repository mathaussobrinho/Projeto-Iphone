import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Card, KeyboardAwareModalSheet, PrimaryButton, Screen, SectionHeader, StatCard } from '@/components';
import { useFinanceData } from '@/hooks/useFinanceData';
import { colors, neonGlow, radius, spacing, typography } from '@/theme';
import type { FinanceSummaryField, FixedExpense } from '@/types';
import { formatCurrency } from '@/utils/currency';

type EditTarget =
  | { kind: 'summary'; field: FinanceSummaryField; label: string }
  | { kind: 'fixed'; expense: FixedExpense }
  | { kind: 'fixed-create' };

export default function FinanceScreen() {
  const {
    summary,
    fixedExpenses,
    loading,
    usesApi,
    updateSummaryField,
    updateFixedExpenseAmount,
    addFixedExpense,
    removeFixedExpense,
    reload,
  } = useFinanceData();

  useFocusEffect(
    useCallback(() => {
      if (usesApi) {
        void reload();
      }
    }, [reload, usesApi]),
  );
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [draft, setDraft] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [saving, setSaving] = useState(false);

  function openSummaryEdit(field: FinanceSummaryField, label: string) {
    if (!usesApi) {
      Alert.alert('Financeiro', 'Conecte o servidor para editar valores.');
      return;
    }
    const current =
      field === 'incomeMonth' ? summary.incomeManualMonth : summary[field];
    setDraft(String(current).replace('.', ','));
    setEditTarget({
      kind: 'summary',
      field,
      label: field === 'incomeMonth' ? 'Outras receitas (sem CR)' : label,
    });
  }

  function openFixedEdit(expense: FixedExpense) {
    if (!usesApi) {
      Alert.alert('Financeiro', 'Conecte o servidor para editar despesas.');
      return;
    }
    setDraftTitle('');
    setDraft(expense.amount > 0 ? String(expense.amount).replace('.', ',') : '');
    setEditTarget({ kind: 'fixed', expense });
  }

  function openFixedCreate() {
    if (!usesApi) {
      Alert.alert('Financeiro', 'Conecte o servidor para criar despesas.');
      return;
    }
    setDraftTitle('');
    setDraft('');
    setEditTarget({ kind: 'fixed-create' });
  }

  function confirmDeleteFixed(expense: FixedExpense) {
    Alert.alert(
      'Excluir despesa',
      `Remover "${expense.title}" da lista?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => void deleteFixed(expense),
        },
      ],
    );
  }

  async function deleteFixed(expense: FixedExpense) {
    setSaving(true);
    try {
      await removeFixedExpense(expense.id);
      setEditTarget(null);
    } catch (error) {
      Alert.alert(
        'Financeiro',
        error instanceof Error ? error.message : 'Não foi possível excluir.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmEdit() {
    if (!editTarget) {
      return;
    }

    if (editTarget.kind === 'fixed-create') {
      const title = draftTitle.trim();
      if (title.length === 0) {
        Alert.alert('Nome obrigatório', 'Informe o nome da despesa (ex.: Academia).');
        return;
      }

      const value = draft.length === 0 ? 0 : Number(draft.replace(',', '.'));
      if (!Number.isFinite(value) || value < 0) {
        Alert.alert('Valor inválido', 'Use apenas números (ex.: 2200 ou 150,50).');
        return;
      }

      setSaving(true);
      try {
        await addFixedExpense(title, value);
        setEditTarget(null);
      } catch (error) {
        Alert.alert(
          'Financeiro',
          error instanceof Error ? error.message : 'Não foi possível criar.',
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    const value = Number(draft.replace(',', '.'));
    if (!Number.isFinite(value) || value < 0) {
      Alert.alert('Valor inválido', 'Use apenas números (ex.: 2200 ou 150,50).');
      return;
    }

    setSaving(true);
    try {
      if (editTarget.kind === 'summary') {
        await updateSummaryField(editTarget.field, value);
      } else {
        await updateFixedExpenseAmount(editTarget.expense.id, value);
      }
      setEditTarget(null);
    } catch (error) {
      Alert.alert(
        'Financeiro',
        error instanceof Error ? error.message : 'Não foi possível salvar.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <SectionHeader
        title="Financeiro"
        subtitle="Receitas, fixas e contas a receber. Toque nos cards editáveis."
      />
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.loadingText}>Carregando resumo...</Text>
        </View>
      ) : (
        <>
          <View style={styles.dashboard}>
            <Pressable
              style={styles.cardSlot}
              onPress={() => openSummaryEdit('balance', 'Saldo atual')}
            >
              <StatCard
                label="Saldo atual"
                value={formatCurrency(summary.balance)}
                hint="Toque para editar"
                accent="cyan"
              />
            </Pressable>
            <Pressable
              style={styles.cardSlot}
              onPress={() => openSummaryEdit('incomeMonth', 'Receitas')}
            >
              <StatCard
                label="Receitas"
                value={formatCurrency(summary.incomeMonth)}
                hint={
                  summary.receivableMonth > 0
                    ? `+ ${formatCurrency(summary.receivableMonth)} do CR neste mês`
                    : 'Salário/outras; CR entra automaticamente'
                }
                accent="violet"
              />
            </Pressable>
            <View style={styles.cardRow}>
              <Pressable
                style={styles.cardSlotHalf}
                onPress={() => openSummaryEdit('savedMonth', 'Guardado')}
              >
                <StatCard
                  label="Guardado"
                  value={formatCurrency(summary.savedMonth)}
                  hint="Toque para editar"
                  accent="magenta"
                />
              </Pressable>
              <View style={styles.cardSlotHalf}>
                <StatCard
                  label="Despesas fixas"
                  value={formatCurrency(summary.expenseMonth)}
                  hint="Soma das linhas abaixo"
                  accent="cyan"
                />
              </View>
            </View>
            <View style={styles.cardRow}>
              <View style={styles.cardSlotHalf}>
                <StatCard
                  label="Sobra do mês"
                  value={formatCurrency(summary.remainingMonth)}
                  hint="Receitas − fixas − guardado"
                  accent="violet"
                  valueVariant={summary.remainingMonth < 0 ? 'negative' : 'default'}
                />
              </View>
              <View style={styles.cardSlotHalf}>
                <StatCard
                  label="A receber no mês"
                  value={formatCurrency(summary.receivableMonth)}
                  hint="Parcelas e recorrentes"
                  accent="magenta"
                />
              </View>
            </View>
          </View>

          {usesApi ? (
            <View style={styles.addRow}>
              <PrimaryButton
                label="Contas a receber (CR)"
                onPress={() => router.push('/finance/receivables')}
              />
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Despesas fixas do mês</Text>
          <Text style={styles.sectionHint}>
            Preencha o valor mensal de cada conta. O total atualiza automaticamente.
          </Text>
          {usesApi ? (
            <View style={styles.addRow}>
              <PrimaryButton label="Nova despesa fixa" onPress={openFixedCreate} />
            </View>
          ) : null}
          <View style={styles.list}>
            {fixedExpenses.map((expense) => (
              <Card key={expense.id}>
                <View style={styles.row}>
                  <Pressable style={styles.flex} onPress={() => openFixedEdit(expense)}>
                    <Text style={styles.title}>{expense.title}</Text>
                    <Text style={styles.meta}>Toque para editar o valor</Text>
                  </Pressable>
                  <Pressable onPress={() => openFixedEdit(expense)}>
                    <Text style={styles.amount}>
                      {expense.amount > 0 ? formatCurrency(expense.amount) : '—'}
                    </Text>
                  </Pressable>
                  {usesApi ? (
                    <Pressable
                      accessibilityLabel={`Excluir ${expense.title}`}
                      onPress={() => confirmDeleteFixed(expense)}
                      style={styles.deleteBtn}
                    >
                      <Text style={styles.deleteBtnText}>✕</Text>
                    </Pressable>
                  ) : null}
                </View>
              </Card>
            ))}
            {fixedExpenses.length === 0 ? (
              <Text style={styles.meta}>
                {usesApi
                  ? 'Nenhuma despesa fixa ainda.'
                  : 'Conecte a API para carregar e editar despesas fixas.'}
              </Text>
            ) : null}
          </View>
        </>
      )}

      <KeyboardAwareModalSheet
        visible={editTarget !== null}
        variant="center"
        onClose={() => setEditTarget(null)}
      >
          <View style={[styles.modalCard, neonGlow(colors.neonCyan, 'medium')]}>
            <Text style={styles.modalTitle}>
              {editTarget?.kind === 'summary'
                ? editTarget.label
                : editTarget?.kind === 'fixed-create'
                  ? 'Nova despesa fixa'
                  : editTarget?.expense.title ?? 'Valor'}
            </Text>
            {editTarget?.kind === 'fixed-create' ? (
              <TextInput
                value={draftTitle}
                onChangeText={setDraftTitle}
                placeholder="Nome (ex.: Plano de saúde)"
                placeholderTextColor={colors.muted}
                style={styles.modalInput}
                autoFocus
              />
            ) : null}
            <TextInput
              value={draft}
              onChangeText={setDraft}
              keyboardType="decimal-pad"
              placeholder={
                editTarget?.kind === 'fixed-create' ? 'Valor mensal (opcional)' : '0,00'
              }
              placeholderTextColor={colors.muted}
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <PrimaryButton
                label={
                  saving
                    ? 'Salvando...'
                    : editTarget?.kind === 'fixed-create'
                      ? 'Criar'
                      : 'Salvar'
                }
                disabled={saving}
                onPress={() => void confirmEdit()}
              />
              {editTarget?.kind === 'fixed' ? (
                <PrimaryButton
                  label="Excluir despesa"
                  variant="magenta"
                  disabled={saving}
                  onPress={() => confirmDeleteFixed(editTarget.expense)}
                />
              ) : null}
              <PrimaryButton
                label="Cancelar"
                variant="magenta"
                disabled={saving}
                onPress={() => setEditTarget(null)}
              />
            </View>
          </View>
      </KeyboardAwareModalSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.caption,
    color: colors.muted,
  },
  dashboard: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'stretch',
  },
  cardSlot: {
    width: '100%',
  },
  cardSlotHalf: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  sectionHint: {
    ...typography.caption,
    color: colors.muted,
    marginBottom: spacing.md,
  },
  addRow: {
    marginBottom: spacing.md,
  },
  list: {
    gap: spacing.md,
  },
  deleteBtn: {
    marginLeft: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.neonMagenta,
  },
  deleteBtnText: {
    ...typography.body,
    color: colors.neonMagenta,
    fontWeight: '700',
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
  amount: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalTitle: {
    ...typography.heading,
    color: colors.text,
  },
  modalInput: {
    ...typography.body,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  modalActions: {
    gap: spacing.sm,
  },
});