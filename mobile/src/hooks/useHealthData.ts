import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { mockActivities } from '@/data/mock';
import { useSettings } from '@/hooks/useSettings';
import {
  fetchActivities,
  fetchHealthSummary,
  fetchWeightHistory,
  patchHealthProfile,
  postWeightLog,
  syncStravaActivities,
  type HealthProfilePatch,
  type HealthSummary,
  type WeightHistoryEntry,
} from '@/services/healthApi';
import type { Activity } from '@/types';
import { isValidApiUrl } from '@/utils/apiUrl';
import { scheduleWorkoutIdleReminder } from '@/utils/workoutReminders';

const defaultSummary: HealthSummary = {
  workoutsThisWeek: 0,
  weeklyTarget: 4,
  daysSinceLastWorkout: 0,
  lastActivityDate: null,
  heightCm: null,
  weightKg: null,
  bmi: null,
  bodyFatPercent: null,
  waistCm: null,
  workoutReminderAfterDays: 3,
  workoutsThisMonth: 0,
  totalDistanceKmMonth: 0,
  totalCaloriesMonth: 0,
  topActivityTypeMonth: null,
  weightTrendDeltaKg: null,
};

export function useHealthData() {
  const { apiUrl, isReady } = useSettings();
  const [activities, setActivities] = useState<Activity[]>(mockActivities);
  const [summary, setSummary] = useState<HealthSummary>(defaultSummary);
  const [weightHistory, setWeightHistory] = useState<WeightHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const usesApi = isValidApiUrl(apiUrl);

  const reload = useCallback(async () => {
    if (!isReady) {
      return;
    }

    if (!usesApi) {
      setActivities(mockActivities);
      setSummary(defaultSummary);
      setWeightHistory([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [remoteActivities, remoteSummary, remoteWeights] = await Promise.all([
        fetchActivities(apiUrl),
        fetchHealthSummary(apiUrl),
        fetchWeightHistory(apiUrl),
      ]);
      setActivities(remoteActivities);
      setSummary(remoteSummary);
      setWeightHistory(remoteWeights);
      void scheduleWorkoutIdleReminder(
        remoteSummary.daysSinceLastWorkout,
        remoteSummary.workoutReminderAfterDays,
      );
    } catch {
      setActivities(mockActivities);
      setSummary(defaultSummary);
      setWeightHistory([]);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, isReady, usesApi]);

  const patchProfile = useCallback(
    async (patch: HealthProfilePatch) => {
      if (!usesApi) {
        throw new Error('API offline');
      }
      const updated = await patchHealthProfile(apiUrl, patch);
      setSummary(updated);
      if (patch.weightKg !== undefined) {
        const weights = await fetchWeightHistory(apiUrl);
        setWeightHistory(weights);
      }
    },
    [apiUrl, usesApi],
  );

  const logWeight = useCallback(
    async (weightKg: number) => {
      if (!usesApi) {
        throw new Error('API offline');
      }
      const updated = await postWeightLog(apiUrl, weightKg);
      setSummary(updated);
      const weights = await fetchWeightHistory(apiUrl);
      setWeightHistory(weights);
    },
    [apiUrl, usesApi],
  );

  const syncStrava = useCallback(async () => {
    if (!usesApi) {
      throw new Error('API offline');
    }
    setSyncing(true);
    try {
      const result = await syncStravaActivities(apiUrl);
      await reload();
      return result;
    } finally {
      setSyncing(false);
    }
  }, [apiUrl, reload, usesApi]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return {
    activities,
    summary,
    weightHistory,
    loading,
    syncing,
    usesApi,
    reload,
    patchProfile,
    logWeight,
    syncStrava,
  };
};