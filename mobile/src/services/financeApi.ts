import { apiFetch } from '@/services/apiFetch';
import type {
  FinanceSummary,
  FinanceSummaryField,
  AccountReceivable,
  FixedExpense,
  FinancialTransaction,
  ReceivableKind,
} from '@/types';
import { normalizeApiUrl } from '@/utils/apiUrl';

async function parseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) {
      return body.error;
    }
  } catch {
    // ignore
  }

  return `O servidor respondeu com status ${response.status}.`;
}

function normalizeFinanceSummary(
  raw: FinanceSummary & { remainingMonth?: number; incomeManualMonth?: number },
): FinanceSummary {
  const receivableMonth =
    typeof raw.receivableMonth === 'number' && Number.isFinite(raw.receivableMonth)
      ? raw.receivableMonth
      : 0;

  const incomeManualMonth =
    typeof raw.incomeManualMonth === 'number' && Number.isFinite(raw.incomeManualMonth)
      ? raw.incomeManualMonth
      : Math.max(0, raw.incomeMonth - receivableMonth);

  const incomeMonth =
    typeof raw.incomeMonth === 'number' && Number.isFinite(raw.incomeMonth)
      ? raw.incomeMonth
      : incomeManualMonth + receivableMonth;

  const remainingMonth =
    typeof raw.remainingMonth === 'number' && Number.isFinite(raw.remainingMonth)
      ? raw.remainingMonth
      : incomeMonth - raw.expenseMonth - raw.savedMonth;

  return {
    ...raw,
    incomeMonth,
    incomeManualMonth,
    remainingMonth,
    receivableMonth,
  };
}

export async function fetchFinanceSummary(apiUrl: string): Promise<FinanceSummary> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/summary`);

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return normalizeFinanceSummary((await response.json()) as FinanceSummary);
}

export async function fetchFinanceTransactions(
  apiUrl: string,
): Promise<FinancialTransaction[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/transactions`);

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as FinancialTransaction[];
}

export async function fetchFixedExpenses(apiUrl: string): Promise<FixedExpense[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/fixed-expenses`);

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as FixedExpense[];
}

export async function patchFinanceSummary(
  apiUrl: string,
  field: FinanceSummaryField,
  value: number,
): Promise<FinanceSummary> {
  const base = normalizeApiUrl(apiUrl);
  const body: Record<string, number> = { [field]: value };
  const response = await apiFetch(`${base}/api/finance/summary`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return normalizeFinanceSummary((await response.json()) as FinanceSummary);
}

export async function patchFixedExpense(
  apiUrl: string,
  id: string,
  amount: number,
): Promise<FixedExpense> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/fixed-expenses/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as FixedExpense;
}

export async function createFixedExpense(
  apiUrl: string,
  title: string,
  amount: number,
): Promise<FixedExpense> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/fixed-expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: title.trim(), amount }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as FixedExpense;
}

export async function deleteFixedExpense(apiUrl: string, id: string): Promise<void> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/fixed-expenses/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok && response.status !== 204) {
    throw new Error(await parseError(response));
  }
}

export type UpsertReceivablePayload = {
  title: string;
  kind: ReceivableKind;
  amount: number;
  dayOfMonth: number;
  totalInstallments: number | null;
  paidInstallments: number;
  firstDueDate: string;
  endDate: string | null;
  expectedDate: string | null;
  isSettled?: boolean;
};

export async function fetchReceivables(apiUrl: string): Promise<AccountReceivable[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/receivables`);

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const raw = (await response.json()) as (AccountReceivable & {
    canRegisterPayment?: boolean;
    lastPaymentRecordedOn?: string | null;
  })[];

  return raw.map((item) => ({
    ...item,
    lastPaymentRecordedOn: item.lastPaymentRecordedOn ?? null,
    canRegisterPayment: item.canRegisterPayment ?? true,
  }));
}

export async function createReceivable(
  apiUrl: string,
  payload: UpsertReceivablePayload,
): Promise<AccountReceivable> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/receivables`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as AccountReceivable;
}

export async function updateReceivable(
  apiUrl: string,
  id: string,
  payload: UpsertReceivablePayload,
): Promise<AccountReceivable> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/receivables/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as AccountReceivable;
}

export async function deleteReceivable(apiUrl: string, id: string): Promise<void> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/receivables/${id}`, { method: 'DELETE' });

  if (!response.ok && response.status !== 204) {
    throw new Error(await parseError(response));
  }
}

export async function registerReceivablePayment(
  apiUrl: string,
  id: string,
): Promise<AccountReceivable> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/finance/receivables/${id}/register-payment`, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as AccountReceivable;
}