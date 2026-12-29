import { useCallback, useEffect, useState } from 'react';

import { useSettings } from '@/hooks/useSettings';
import {
  createReceivable,
  deleteReceivable,
  fetchReceivables,
  registerReceivablePayment,
  updateReceivable,
  type UpsertReceivablePayload,
} from '@/services/financeApi';
import type { AccountReceivable } from '@/types';
import { isValidApiUrl } from '@/utils/apiUrl';

export function useReceivables() {
  const { apiUrl, isReady } = useSettings();
  const usesApi = isValidApiUrl(apiUrl);
  const [items, setItems] = useState<AccountReceivable[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!usesApi) {
      setItems([]);
      setLoading(false);
      return;
    }

    const remote = await fetchReceivables(apiUrl);
    setItems(remote);
  }, [apiUrl, usesApi]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        await reload();
      } catch {
        if (!cancelled) {
          setItems([]);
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
  }, [isReady, reload]);

  const save = useCallback(
    async (payload: UpsertReceivablePayload, id?: string) => {
      if (!usesApi) {
        throw new Error('API offline');
      }

      if (id) {
        const updated = await updateReceivable(apiUrl, id, payload);
        setItems((list) => list.map((item) => (item.id === id ? updated : item)));
        return updated;
      }

      const created = await createReceivable(apiUrl, payload);
      setItems((list) => [...list, created]);
      return created;
    },
    [apiUrl, usesApi],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!usesApi) {
        throw new Error('API offline');
      }

      await deleteReceivable(apiUrl, id);
      setItems((list) => list.filter((item) => item.id !== id));
    },
    [apiUrl, usesApi],
  );

  const registerPayment = useCallback(
    async (id: string) => {
      if (!usesApi) {
        throw new Error('API offline');
      }

      const updated = await registerReceivablePayment(apiUrl, id);
      setItems((list) => list.map((item) => (item.id === id ? updated : item)));
      return updated;
    },
    [apiUrl, usesApi],
  );

  return {
    items,
    loading,
    usesApi,
    reload,
    save,
    remove,
    registerPayment,
  };
}