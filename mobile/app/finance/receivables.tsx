import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Card, KeyboardAwareModalSheet, PrimaryButton, Screen, SectionHeader } from '@/components';
import { useReceivables } from '@/hooks/useReceivables';
import type { UpsertReceivablePayload } from '@/services/financeApi';
import { colors, neonGlow, radius, spacing, typography } from '@/theme';
import type { AccountReceivable, ReceivableKind } from '@/types';
import { formatCurrency } from '@/utils/currency';

type FormState = {
  title: string;
  kind: ReceivableKind;
  amount: string;
  dayOfMonth: string;
  totalInstallments: string;
  paidInstallments: string;
  firstDueDate: string;
  endDate: string;
  expectedDate: string;
  hasEndDate: boolean;
};

const emptyForm = (): FormState => ({
  title: '',
  kind: 'installments',
  amount: '',
  dayOfMonth: '10',
  totalInstallments: '',
  paidInstallments: '0',
  firstDueDate: '',
  endDate: '',
  expectedDate: '',
  hasEndDate: false,
});

const kindOptions: { kind: ReceivableKind; label: string }[] = [
  { kind: 'installments', label: 'Parcelado' },
  { kind: 'recurring', label: 'Recorrente' },
  { kind: 'oneTime', label: 'Valor único' },
];

function kindTitle(kind: ReceivableKind) {
  return kindOptions.find((item) => item.kind === kind)?.label ?? kind;
}

function itemToForm(item: AccountReceivable): FormState {
  return {
    title: item.title,
    kind: item.kind,
    amount: String(item.amount).replace('.', ','),
    dayOfMonth: String(item.dayOfMonth),
    totalInstallments: item.totalInstallments ? String(item.totalInstallments) : '',
    paidInstallments: String(item.paidInstallments),
    firstDueDate: item.firstDueDate,
    endDate: item.endDate ?? '',
    expectedDate: item.expectedDate ?? '',
    hasEndDate: Boolean(item.endDate),
  };
}

function parseForm(form: FormState): UpsertReceivablePayload {
  const amount = Number(form.amount.replace(',', '.'));
  const dayOfMonth = Number(form.dayOfMonth);
  const totalInstallments =
    form.kind === 'installments' ? Number(form.totalInstallments) : null;
  const paidInstallments =
    form.kind === 'installments' ? Number(form.paidInstallments) : 0;

  return {
    title: form.title.trim(),
    kind: form.kind,
    amount,
    dayOfMonth: form.kind === 'oneTime' ? 1 : dayOfMonth,
    totalInstallments,
    paidInstallments,
    firstDueDate:
      form.kind === 'oneTime'
        ? form.expectedDate.trim()
        : form.firstDueDate.trim(),
    endDate:
      form.kind === 'recurring' && form.hasEndDate && form.endDate.trim()
        ? form.endDate.trim()
        : null,
    expectedDate: form.kind === 'oneTime' ? form.expectedDate.trim() : null,
    isSettled: false,
  };
}

export default function ReceivablesScreen() {
  const { items, loading, usesApi, save, remove, registerPayment, reload } = useReceivables();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const editorTitle = useMemo(
    () => (editingId ? 'Editar conta a receber' : 'Nova conta a receber'),
    [editingId],
  );

  function openCreate() {
    if (!usesApi) {
      Alert.alert('Financeiro', 'Conecte o servidor para criar contas a receber.');
      return;
    }
    setEditingId(null);
    setForm(emptyForm());
    setEditorOpen(true);
  }

  function openEdit(item: AccountReceivable) {
    setEditingId(item.id);
    setForm(itemToForm(item));
    setEditorOpen(true);
  }

  async function confirmSave() {
    if (form.title.trim().length === 0) {
      Alert.alert('Nome obrigatório', 'Ex.: Lote vendido, Nacional, Entrada futura');
      return;
    }

    try {
      const payload = parseForm(form);
      if (!Number.isFinite(payload.amount) || payload.amount < 0) {
        throw new Error('Valor inválido.');
      }
      if (payload.kind !== 'oneTime' && (!Number.isFinite(payload.dayOfMonth) || payload.dayOfMonth < 1)) {
        throw new Error('Dia do vencimento inválido (1 a 31).');
      }

      setSaving(true);
      await save(payload, editingId ?? undefined);
      setEditorOpen(false);
      await reload();
    } catch (error) {
      Alert.alert(
        'Contas a receber',
        error instanceof Error ? error.message : 'Não foi possível salvar.',
      );
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(item: AccountReceivable) {
    Alert.alert('Excluir', `Remover "${item.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => void deleteItem(item.id),
      },
    ]);
  }

  async function deleteItem(id: string) {
    try {
      await remove(id);
      setEditorOpen(false);
    } catch (error) {
      Alert.alert(
        'Contas a receber',
        error instanceof Error ? error.message : 'Não foi possível excluir.',
      );
    }
  }

  function confirmRegisterPayment(item: AccountReceivable) {
    if (!item.canRegisterPayment) {
      return;
    }

    const isInstallment = item.kind === 'installments';
    const nextCount = isInstallment ? item.paidInstallments + 1 : null;
    const message = isInstallment
      ? `Registrar parcela ${nextCount}/${item.totalInstallments} de "${item.title}" (${formatCurrency(item.amount)})? Só é possível 1 registro por mês.`
      : `Marcar "${item.title}" como recebido (${formatCurrency(item.amount)})?`;

    Alert.alert(isInstallment ? 'Confirmar parcela' : 'Confirmar recebimento', message, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: isInstallment ? 'Registrar +1' : 'Confirmar',
        onPress: () => void onRegisterPayment(item),
      },
    ]);
  }

  async function onRegisterPayment(item: AccountReceivable) {
    try {
      await registerPayment(item.id);
      await reload();
    } catch (error) {
      Alert.alert(
        'Contas a receber',
        error instanceof Error ? error.message : 'Não foi possível registrar.',
      );
    }
  }

  function paymentButtonLabel(item: AccountReceivable) {
    if (!item.canRegisterPayment) {
      if (item.lastPaymentRecordedOn) {
        return `Registrado em ${formatDateBr(item.lastPaymentRecordedOn)}`;
      }
      if (item.kind === 'oneTime' && item.isSettled) {
        return 'Recebido';
      }
      return 'Indisponível';
    }
    return item.kind === 'oneTime' ? 'Marcar recebido' : '+ 1 parcela';
  }

  return (
    <Screen>
      <SectionHeader
        title="Contas a receber"
        subtitle="Parcelas, recorrentes ou valor único. Use + parcela quando receber."
      />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <>
          {usesApi ? (
            <PrimaryButton label="Nova conta a receber" onPress={openCreate} />
          ) : (
            <Text style={styles.hint}>Conecte a API em Configurações.</Text>
          )}
          <View style={styles.list}>
            {items.map((item) => (
              <Card key={item.id}>
                <Pressable onPress={() => openEdit(item)}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.meta}>
                    {kindTitle(item.kind)} · {formatCurrency(item.amount)}
                    {item.kind === 'installments' ? ' / parcela' : ''}
                  </Text>
                  <Text style={styles.meta}>{item.progressLabel}</Text>
                  {item.nextDueDate ? (
                    <Text style={styles.meta}>Próximo: {formatDateBr(item.nextDueDate)}</Text>
                  ) : null}
                  {item.lastPaymentRecordedOn ? (
                    <Text style={styles.paidBadge}>
                      Último registro: {formatDateBr(item.lastPaymentRecordedOn)}
                    </Text>
                  ) : null}
                </Pressable>
                <View style={styles.actions}>
                  {item.kind === 'installments' || item.kind === 'oneTime' ? (
                    <PrimaryButton
                      label={paymentButtonLabel(item)}
                      disabled={!item.canRegisterPayment}
                      onPress={() => confirmRegisterPayment(item)}
                    />
                  ) : null}
                  <Pressable onPress={() => confirmDelete(item)} style={styles.deleteBtn}>
                    <Text style={styles.deleteText}>Excluir</Text>
                  </Pressable>
                </View>
              </Card>
            ))}
            {items.length === 0 && usesApi ? (
              <Text style={styles.hint}>Nenhuma conta cadastrada ainda.</Text>
            ) : null}
          </View>
        </>
      )}

      <KeyboardAwareModalSheet visible={editorOpen} onClose={() => setEditorOpen(false)}>
        <View style={[styles.modalCard, neonGlow(colors.neonCyan, 'medium')]}>
            <Text style={styles.modalTitle}>{editorTitle}</Text>
            <Text style={styles.formHint}>
              Role a tela se o teclado cobrir algum campo. Datas: AAAA-MM-DD.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Nome"
              placeholderTextColor={colors.muted}
              value={form.title}
              onChangeText={(title) => setForm((f) => ({ ...f, title }))}
            />
            <View style={styles.chips}>
              {kindOptions.map((opt) => (
                <Pressable
                  key={opt.kind}
                  style={[styles.chip, form.kind === opt.kind && styles.chipActive]}
                  onPress={() => setForm((f) => ({ ...f, kind: opt.kind }))}
                >
                  <Text
                    style={[styles.chipText, form.kind === opt.kind && styles.chipTextActive]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="Valor (R$)"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              value={form.amount}
              onChangeText={(amount) => setForm((f) => ({ ...f, amount }))}
            />
            {form.kind !== 'oneTime' ? (
              <TextInput
                style={styles.input}
                placeholder="Dia do vencimento (ex.: 10)"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                value={form.dayOfMonth}
                onChangeText={(dayOfMonth) => setForm((f) => ({ ...f, dayOfMonth }))}
              />
            ) : null}
            {form.kind === 'installments' ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Total de parcelas"
                  placeholderTextColor={colors.muted}
                  keyboardType="number-pad"
                  value={form.totalInstallments}
                  onChangeText={(totalInstallments) =>
                    setForm((f) => ({ ...f, totalInstallments }))
                  }
                />
                <TextInput
                  style={styles.input}
                  placeholder="Parcelas já pagas"
                  placeholderTextColor={colors.muted}
                  keyboardType="number-pad"
                  value={form.paidInstallments}
                  onChangeText={(paidInstallments) =>
                    setForm((f) => ({ ...f, paidInstallments }))
                  }
                />
                <TextInput
                  style={styles.input}
                  placeholder="Data da 1ª parcela (AAAA-MM-DD)"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={form.firstDueDate}
                  onChangeText={(firstDueDate) => setForm((f) => ({ ...f, firstDueDate }))}
                />
              </>
            ) : null}
            {form.kind === 'recurring' ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Início (AAAA-MM-DD)"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={form.firstDueDate}
                  onChangeText={(firstDueDate) => setForm((f) => ({ ...f, firstDueDate }))}
                />
                <Pressable
                  style={styles.checkRow}
                  onPress={() => setForm((f) => ({ ...f, hasEndDate: !f.hasEndDate }))}
                >
                  <Text style={styles.checkMark}>{form.hasEndDate ? '☑' : '☐'}</Text>
                  <Text style={styles.meta}>Tem data de término</Text>
                </Pressable>
                {form.hasEndDate ? (
                  <TextInput
                    style={styles.input}
                    placeholder="Término (AAAA-MM-DD)"
                    placeholderTextColor={colors.muted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={form.endDate}
                    onChangeText={(endDate) => setForm((f) => ({ ...f, endDate }))}
                  />
                ) : null}
              </>
            ) : null}
            {form.kind === 'oneTime' ? (
              <TextInput
                style={styles.input}
                placeholder="Data prevista de entrada (AAAA-MM-DD)"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                autoCorrect={false}
                value={form.expectedDate}
                onChangeText={(expectedDate) => setForm((f) => ({ ...f, expectedDate }))}
              />
            ) : null}
            <PrimaryButton
              label={saving ? 'Salvando...' : 'Salvar'}
              disabled={saving}
              onPress={() => void confirmSave()}
            />
            {editingId ? (
              <PrimaryButton
                label="Excluir"
                variant="magenta"
                disabled={saving}
                onPress={() => {
                  const item = items.find((x) => x.id === editingId);
                  if (item) {
                    confirmDelete(item);
                  }
                }}
              />
            ) : null}
            <PrimaryButton
              label="Cancelar"
              variant="magenta"
              disabled={saving}
              onPress={() => setEditorOpen(false)}
            />
          </View>
      </KeyboardAwareModalSheet>
    </Screen>
  );
}

function formatDateBr(iso: string) {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) {
    return iso;
  }
  return `${d}/${m}/${y}`;
}

const styles = StyleSheet.create({
  center: { marginTop: spacing.xl, alignItems: 'center' },
  hint: { ...typography.caption, color: colors.muted, marginTop: spacing.md },
  list: { marginTop: spacing.lg, gap: spacing.md },
  title: { ...typography.body, color: colors.text, fontWeight: '700' },
  meta: { ...typography.caption, color: colors.muted, marginTop: 2 },
  paidBadge: {
    ...typography.caption,
    color: colors.neonCyan,
    marginTop: spacing.xs,
    fontWeight: '600',
  },
  actions: { marginTop: spacing.sm, gap: spacing.sm },
  deleteBtn: { alignSelf: 'flex-start', paddingVertical: spacing.xs },
  deleteText: { color: colors.neonMagenta, fontWeight: '600' },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  modalTitle: { ...typography.heading, color: colors.text },
  formHint: { ...typography.caption, color: colors.muted },
  input: {
    ...typography.body,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  chipActive: { borderColor: colors.neonCyan, backgroundColor: 'rgba(0,255,255,0.08)' },
  chipText: { ...typography.caption, color: colors.muted },
  chipTextActive: { color: colors.neonCyan, fontWeight: '600' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  checkMark: { color: colors.text, fontSize: 18 },
});