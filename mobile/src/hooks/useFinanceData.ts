import { useCallback, useEffect, useState } from 'react';

import { mockFinanceSummary } from '@/data/mock';
import { useSettings } from '@/hooks/useSettings';
import {
  fetchFinanceSummary,
  createFixedExpense,
  deleteFixedExpense,
  fetchFixedExpenses,
  patchFinanceSummary,
  patchFixedExpense,
} from '@/services/financeApi';
import type { FinanceSummary, FinanceSummaryField, FixedExpense } from '@/types';
import { isValidApiUrl } from '@/utils/apiUrl';

export function useFinanceData() {
  const { apiUrl, isReady } = useSettings();
  const [summary, setSummary] = useState<FinanceSummary>(mockFinanceSummary);
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const usesApi = isValidApiUrl(apiUrl);

  const reload = useCallback(async () => {
    if (!usesApi) {
      setLoading(false);
      return;
    }

    const [remoteSummary, remoteFixed] = await Promise.all([
      fetchFinanceSummary(apiUrl),
      fetchFixedExpenses(apiUrl),
    ]);
    setSummary(remoteSummary);
    setFixedExpenses(remoteFixed);
  }, [apiUrl, usesApi]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        if (!usesApi) {
          return;
        }
        await reload();
      } catch {
        if (!cancelled) {
          setSummary(mockFinanceSummary);
          setFixedExpenses([]);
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
  }, [isReady, reload, usesApi]);

  const updateSummaryField = useCallback(
    async (field: FinanceSummaryField, value: number) => {
      if (!usesApi) {
        throw new Error('API offline');
      }
      const updated = await patchFinanceSummary(apiUrl, field, value);
      setSummary(updated);
    },
    [apiUrl, usesApi],
  );

  const updateFixedExpenseAmount = useCallback(
    async (id: string, amount: number) => {
      if (!usesApi) {
        throw new Error('API offline');
      }
      await patchFixedExpense(apiUrl, id, amount);
      const remoteSummary = await fetchFinanceSummary(apiUrl);
      setSummary(remoteSummary);
      setFixedExpenses((items) =>
        items.map((item) => (item.id === id ? { ...item, amount } : item)),
      );
    },
    [apiUrl, usesApi],
  );

  const addFixedExpense = useCallback(
    async (title: string, amount: number) => {
      if (!usesApi) {
        throw new Error('API offline');
      }
      const created = await createFixedExpense(apiUrl, title, amount);
      const remoteSummary = await fetchFinanceSummary(apiUrl);
      setSummary(remoteSummary);
      setFixedExpenses((items) => [...items, created]);
    },
    [apiUrl, usesApi],
  );

  const removeFixedExpense = useCallback(
    async (id: string) => {
      if (!usesApi) {
        throw new Error('API offline');
      }
      await deleteFixedExpense(apiUrl, id);
      const remoteSummary = await fetchFinanceSummary(apiUrl);
      setSummary(remoteSummary);
      setFixedExpenses((items) => items.filter((item) => item.id !== id));
    },
    [apiUrl, usesApi],
  );

  return {
    summary,
    fixedExpenses,
    loading,
    usesApi,
    updateSummaryField,
    updateFixedExpenseAmount,
    addFixedExpense,
    removeFixedExpense,
    reload,
  };
}