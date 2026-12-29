import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { mockHabits, mockTodayTasks } from '@/data/mock';
import { useSettings } from '@/hooks/useSettings';
import {
  clearWorkoutToday,
  fetchRoutineToday,
  logWorkoutToday,
  toggleHabitToday,
} from '@/services/routineApi';
import type { Activity, DailyWorkoutSlot, Habit } from '@/types';
import { isValidApiUrl } from '@/utils/apiUrl';

const OFFLINE_WORKOUTS: DailyWorkoutSlot[] = [
  {
    workoutType: 'Academia',
    label: 'Academia',
    completedToday: false,
    distanceKm: null,
    activityId: null,
    requiresDistance: false,
    weeklyDone: 0,
    weeklyTarget: 7,
  },
  {
    workoutType: 'Boxe',
    label: 'Boxe',
    completedToday: false,
    distanceKm: null,
    activityId: null,
    requiresDistance: false,
    weeklyDone: 0,
    weeklyTarget: 3,
  },
  {
    workoutType: 'Corrida',
    label: 'Corrida',
    completedToday: false,
    distanceKm: null,
    activityId: null,
    requiresDistance: true,
    weeklyDone: 0,
    weeklyTarget: null,
  },
  {
    workoutType: 'Trilha',
    label: 'Trilha',
    completedToday: false,
    distanceKm: null,
    activityId: null,
    requiresDistance: true,
    weeklyDone: 0,
    weeklyTarget: null,
  },
];

export function useRoutineData() {
  const { apiUrl, isReady } = useSettings();
  const [tasks, setTasks] = useState<string[]>(mockTodayTasks);
  const [habits, setHabits] = useState<Habit[]>(mockHabits);
  const [dailyWorkouts, setDailyWorkouts] = useState<DailyWorkoutSlot[]>(OFFLINE_WORKOUTS);
  const [todayActivities, setTodayActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [usesApi, setUsesApi] = useState(false);

  const reload = useCallback(async () => {
    if (!isReady) {
      return;
    }

    if (!isValidApiUrl(apiUrl)) {
      setTasks(mockTodayTasks);
      setHabits(mockHabits);
      setDailyWorkouts(OFFLINE_WORKOUTS);
      setTodayActivities([]);
      setUsesApi(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const today = await fetchRoutineToday(apiUrl);
      setTasks(today.suggestedTasks);
      setHabits(today.habits);
      setDailyWorkouts(
        today.dailyWorkouts.length > 0 ? today.dailyWorkouts : OFFLINE_WORKOUTS,
      );
      setTodayActivities(today.todayActivities);
      setUsesApi(true);
    } catch {
      setTasks(mockTodayTasks);
      setHabits(mockHabits);
      setDailyWorkouts(OFFLINE_WORKOUTS);
      setTodayActivities([]);
      setUsesApi(false);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, isReady]);

  const toggleHabit = useCallback(
    async (habitId: string) => {
      if (!usesApi || !isValidApiUrl(apiUrl)) {
        return;
      }

      const updated = await toggleHabitToday(apiUrl, habitId);
      setHabits((current) => current.map((habit) => (habit.id === habitId ? updated : habit)));
      await reload();
    },
    [apiUrl, reload, usesApi],
  );

  const logWorkout = useCallback(
    async (workoutType: string, distanceKm?: number) => {
      if (!usesApi || !isValidApiUrl(apiUrl)) {
        throw new Error('API offline');
      }

      try {
        await logWorkoutToday(apiUrl, workoutType, distanceKm);
        await reload();
      } catch (error) {
        // #region agent log
        fetch('http://127.0.0.1:7839/ingest/f898dd85-d3fe-40f5-88d8-914f2a2f3c44', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '09a7c8' },
          body: JSON.stringify({
            sessionId: '09a7c8',
            location: 'useRoutineData.ts:logWorkout',
            message: 'log failed',
            data: {
              workoutType,
              err: error instanceof Error ? error.message : 'unknown',
            },
            timestamp: Date.now(),
            hypothesisId: 'R1',
          }),
        }).catch(() => {});
        // #endregion
        throw error;
      }
    },
    [apiUrl, reload, usesApi],
  );

  const clearWorkout = useCallback(
    async (workoutType: string) => {
      if (!usesApi || !isValidApiUrl(apiUrl)) {
        return;
      }

      await clearWorkoutToday(apiUrl, workoutType);
      await reload();
    },
    [apiUrl, reload, usesApi],
  );

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return {
    tasks,
    habits,
    dailyWorkouts,
    todayActivities,
    loading,
    usesApi,
    toggleHabit,
    logWorkout,
    clearWorkout,
    reload,
  };
}