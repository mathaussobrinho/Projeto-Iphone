import { normalizeApiUrl } from '@/utils/apiUrl';

import { apiFetch } from '@/services/apiFetch';

export type IntegrationProvider = {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  connected: boolean;
  statusMessage: string;
  setupHint: string | null;
};

export async function fetchIntegrations(apiUrl: string): Promise<IntegrationProvider[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/integrations`);
  if (!response.ok) {
    throw new Error(`Falha ao carregar integrações (${response.status}).`);
  }
  return (await response.json()) as IntegrationProvider[];
}

export type IntegrationConnectResult = {
  providerId: string;
  status: string;
  message: string;
  authorizeUrl: string | null;
  setupHint: string | null;
};

export async function setIntegrationEnabled(
  apiUrl: string,
  providerId: string,
  enabled: boolean,
): Promise<IntegrationProvider> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/integrations/${providerId}/enabled`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  if (!response.ok) {
    throw new Error(`Não foi possível alterar a integração (${response.status}).`);
  }
  return (await response.json()) as IntegrationProvider;
}

export async function connectIntegration(
  apiUrl: string,
  providerId: string,
): Promise<IntegrationConnectResult> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/integrations/${providerId}/connect`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? 'Endpoint não encontrado — atualize e reinicie a API no PC.'
        : `Não foi possível iniciar a conexão (${response.status}).`,
    );
  }
  return (await response.json()) as IntegrationConnectResult;
}