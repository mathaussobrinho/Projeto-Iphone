import { useCallback, useEffect, useState } from 'react';

import { INTEGRATION_CATALOG } from '@/constants/integrations';
import {
  connectIntegration,
  fetchIntegrations,
  setIntegrationEnabled,
  type IntegrationConnectResult,
  type IntegrationProvider,
} from '@/services/integrationsApi';
import { isValidApiUrl } from '@/utils/apiUrl';

export type IntegrationsLoadState = {
  items: IntegrationProvider[];
  loading: boolean;
  loadError: string | null;
  fromServer: boolean;
  refresh: () => Promise<void>;
  toggleEnabled: (provider: IntegrationProvider, enabled: boolean) => Promise<void>;
  startConnect: (providerId: string) => Promise<IntegrationConnectResult>;
};

export function useIntegrations(apiUrl: string, isReady: boolean): IntegrationsLoadState {
  const [items, setItems] = useState<IntegrationProvider[]>(INTEGRATION_CATALOG);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fromServer, setFromServer] = useState(false);

  const refresh = useCallback(async () => {
    // #region agent log
    fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
      body: JSON.stringify({
        sessionId: '09a7c8',
        location: 'useIntegrations.ts:refresh',
        message: 'refresh start',
        data: { isReady, apiUrlLen: apiUrl?.length ?? 0, validUrl: isValidApiUrl(apiUrl) },
        timestamp: Date.now(),
        hypothesisId: 'A',
      }),
    }).catch(() => {});
    // #endregion

    if (!isReady || !isValidApiUrl(apiUrl)) {
      setItems(INTEGRATION_CATALOG);
      setFromServer(false);
      setLoadError(
        isReady
          ? 'Informe um endereço válido da API em Configurações (IP do PC, porta 5080).'
          : null,
      );
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const list = await fetchIntegrations(apiUrl);
      // #region agent log
      fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
        body: JSON.stringify({
          sessionId: '09a7c8',
          location: 'useIntegrations.ts:refresh',
          message: 'fetch ok',
          data: { count: list.length, ids: list.map((p) => p.id) },
          timestamp: Date.now(),
          hypothesisId: 'B',
        }),
      }).catch(() => {});
      // #endregion
      setItems(list.length > 0 ? list : INTEGRATION_CATALOG);
      setFromServer(list.length > 0);
      if (list.length === 0) {
        setLoadError('Servidor respondeu, mas a lista veio vazia. Reinicie a API e tente de novo.');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível carregar integrações.';
      // #region agent log
      fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
        body: JSON.stringify({
          sessionId: '09a7c8',
          location: 'useIntegrations.ts:refresh',
          message: 'fetch failed',
          data: { err: message },
          timestamp: Date.now(),
          hypothesisId: 'C',
        }),
      }).catch(() => {});
      // #endregion
      setItems(INTEGRATION_CATALOG);
      setFromServer(false);
      setLoadError(message);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, isReady]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const toggleEnabled = useCallback(
    async (provider: IntegrationProvider, enabled: boolean) => {
      if (!isValidApiUrl(apiUrl)) {
        return;
      }

      const updated = await setIntegrationEnabled(apiUrl, provider.id, enabled);
      setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setFromServer(true);
    },
    [apiUrl],
  );

  const startConnect = useCallback(
    async (providerId: string) => {
      if (!isValidApiUrl(apiUrl)) {
        throw new Error('Configure o endereço da API antes de conectar.');
      }

      const result = await connectIntegration(apiUrl, providerId);
      await refresh();
      return result;
    },
    [apiUrl, refresh],
  );

  return { items, loading, loadError, fromServer, refresh, toggleEnabled, startConnect };
}