import { apiFetch } from '@/services/apiFetch';
import { normalizeApiUrl } from '@/utils/apiUrl';

export type MonitoringAlert = {
  id: string;
  severity: string;
  title: string;
  body: string;
  source: string;
  createdAt: string;
};

export type MonitoringSummary = {
  alerts: MonitoringAlert[];
  digest: string;
  unreadCount: number;
};

export async function fetchMonitoringSummary(apiUrl: string): Promise<MonitoringSummary> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/monitoring/summary`);
  if (!response.ok) {
    throw new Error(`Falha ao carregar monitoramento (${response.status}).`);
  }
  return (await response.json()) as MonitoringSummary;
}

export async function refreshMonitoring(apiUrl: string): Promise<MonitoringSummary> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/monitoring/refresh`, { method: 'POST' });
  if (!response.ok) {
    throw new Error(`Falha ao atualizar alertas (${response.status}).`);
  }
  return (await response.json()) as MonitoringSummary;
}