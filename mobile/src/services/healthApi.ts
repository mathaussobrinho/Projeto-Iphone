import { apiFetch } from '@/services/apiFetch';
import type { Activity } from '@/types';
import { normalizeApiUrl } from '@/utils/apiUrl';

export type HealthSummary = {
  workoutsThisWeek: number;
  weeklyTarget: number;
  daysSinceLastWorkout: number;
  lastActivityDate: string | null;
  heightCm: number | null;
  weightKg: number | null;
  bmi: number | null;
  bodyFatPercent: number | null;
  waistCm: number | null;
  workoutReminderAfterDays: number;
  workoutsThisMonth: number;
  totalDistanceKmMonth: number;
  totalCaloriesMonth: number;
  topActivityTypeMonth: string | null;
  weightTrendDeltaKg: number | null;
};

export type WeightHistoryEntry = {
  date: string;
  weightKg: number;
};

export type HealthProfilePatch = {
  heightCm?: number;
  weightKg?: number;
  bodyFatPercent?: number;
  waistCm?: number;
  weeklyWorkoutTarget?: number;
  workoutReminderAfterDays?: number;
};

export async function fetchActivities(apiUrl: string): Promise<Activity[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/activities`);
  if (!response.ok) {
    throw new Error(`Falha ao carregar atividades (${response.status}).`);
  }
  const items = (await response.json()) as Activity[];
  return items.map((item) => ({
    ...item,
    distanceKm: item.distanceKm ?? undefined,
    calories: item.calories ?? undefined,
  }));
}

export async function fetchHealthSummary(apiUrl: string): Promise<HealthSummary> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/summary`);
  if (!response.ok) {
    throw new Error(`Falha ao carregar resumo de saúde (${response.status}).`);
  }
  return (await response.json()) as HealthSummary;
}

export async function fetchWeightHistory(apiUrl: string): Promise<WeightHistoryEntry[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/weight-history`);
  if (!response.ok) {
    throw new Error(`Falha ao carregar peso (${response.status}).`);
  }
  return (await response.json()) as WeightHistoryEntry[];
}

export async function patchHealthProfile(
  apiUrl: string,
  patch: HealthProfilePatch,
): Promise<HealthSummary> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!response.ok) {
    throw new Error(`Não foi possível salvar (${response.status}).`);
  }
  return (await response.json()) as HealthSummary;
}

export async function postWeightLog(apiUrl: string, weightKg: number): Promise<HealthSummary> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/weight-log`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ weightKg }),
  });
  if (!response.ok) {
    throw new Error(`Não foi possível registrar peso (${response.status}).`);
  }
  return (await response.json()) as HealthSummary;
}

export async function syncStravaActivities(
  apiUrl: string,
): Promise<StravaSyncResult> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/sync/strava`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(`Sincronização indisponível (${response.status}).`);
  }
  return (await response.json()) as StravaSyncResult;
}

export type StravaSyncResult = {
  imported: number;
  updated: number;
  skipped: number;
  fetchedFromStrava: number;
  windowStart: string;
  apiBuild: string;
  stravaError: string | null;
  scanned: { stravaId: string; date: string; name: string }[];
};

export async function deleteActivity(apiUrl: string, id: string): Promise<void> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/activities/${id}`, {
    method: 'DELETE',
  });
  if (response.status === 404) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? 'not found');
  }
  if (!response.ok && response.status !== 204) {
    throw new Error(`Não foi possível excluir (${response.status}).`);
  }
}

export async function createActivity(
  apiUrl: string,
  payload: {
    name: string;
    type: string;
    durationMinutes: number;
    distanceKm?: number;
    calories?: number;
    date: string;
    externalId?: string;
    externalSource?: string;
  },
): Promise<Activity> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/activities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Não foi possível criar a atividade (${response.status}).`);
  }
  return (await response.json()) as Activity;
}

export async function patchActivity(
  apiUrl: string,
  id: string,
  patch: { durationMinutes?: number; calories?: number; distanceKm?: number },
) {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/health-data/activities/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!response.ok) {
    throw new Error(`Não foi possível atualizar a atividade (${response.status}).`);
  }
  return (await response.json()) as Activity;
}