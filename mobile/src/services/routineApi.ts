import { apiFetch } from '@/services/apiFetch';
import type { Activity, DailyWorkoutSlot, Habit, WorkoutMenuOption } from '@/types';
import { normalizeApiUrl } from '@/utils/apiUrl';

export type RoutineToday = {
  suggestedTasks: string[];
  habits: Habit[];
  dailyWorkouts: DailyWorkoutSlot[];
  todayActivities: Activity[];
};

export async function fetchRoutineToday(apiUrl: string): Promise<RoutineToday> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/routine/today`);
  if (!response.ok) {
    throw new Error(`Falha ao carregar rotina (${response.status}).`);
  }
  const payload = (await response.json()) as RoutineToday;
  return {
    suggestedTasks: payload.suggestedTasks ?? [],
    habits: payload.habits ?? [],
    dailyWorkouts: payload.dailyWorkouts ?? [],
    todayActivities: payload.todayActivities ?? [],
  };
}

export async function toggleHabitToday(apiUrl: string, habitId: string): Promise<Habit> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/routine/habits/${habitId}/toggle-today`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(`Não foi possível atualizar o hábito (${response.status}).`);
  }
  return (await response.json()) as Habit;
}

export async function logWorkoutToday(
  apiUrl: string,
  workoutType: string,
  distanceKm?: number,
): Promise<DailyWorkoutSlot> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/routine/workouts/log`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      workoutType,
      distanceKm: distanceKm ?? null,
      durationMinutes: null,
    }),
  });
  if (!response.ok) {
    // #region agent log
    fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
      body: JSON.stringify({
        sessionId: '09a7c8',
        location: 'routineApi.ts:logWorkoutToday',
        message: 'POST workouts/log failed',
        data: { status: response.status, base, workoutType },
        timestamp: Date.now(),
        hypothesisId: 'R1',
      }),
    }).catch(() => {});
    // #endregion
    throw new Error(
      response.status === 404
        ? 'Servidor desatualizado — reinicie a API no PC (rotina nova).'
        : `Não foi possível registrar o treino (${response.status}).`,
    );
  }
  return (await response.json()) as DailyWorkoutSlot;
}

export async function clearWorkoutToday(
  apiUrl: string,
  workoutType: string,
): Promise<DailyWorkoutSlot> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/routine/workouts/today/${encodeURIComponent(workoutType)}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`Não foi possível remover o registro (${response.status}).`);
  }
  return (await response.json()) as DailyWorkoutSlot;
}

export async function fetchWorkoutMenuOptions(apiUrl: string): Promise<WorkoutMenuOption[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/routine/workout-menu`);
  if (!response.ok) {
    throw new Error(`Falha ao carregar opções (${response.status}).`);
  }
  return (await response.json()) as WorkoutMenuOption[];
}

export async function saveWorkoutMenu(
  apiUrl: string,
  workoutTypes: string[],
): Promise<WorkoutMenuOption[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/routine/workout-menu`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workoutTypes }),
  });
  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? 'Servidor desatualizado — reinicie a API no PC.'
        : `Não foi possível salvar (${response.status}).`,
    );
  }
  return (await response.json()) as WorkoutMenuOption[];
}