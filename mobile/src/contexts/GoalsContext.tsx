import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { GOAL_COVERS_STORAGE_KEY, GOALS_STORAGE_KEY } from '@/constants/config';
import { mockGoals } from '@/data/mock';
import { useSettings } from '@/hooks/useSettings';
import { deleteGoalCover, storeGoalCover, type PickedCover } from '@/services/goalCover';
import {
  createGoal as createRemoteGoal,
  deleteGoal as deleteRemoteGoal,
  fetchGoals,
  updateGoal as updateRemoteGoal,
} from '@/services/goalsApi';
import type { Goal, GoalDraft } from '@/types';
import { isValidApiUrl } from '@/utils/apiUrl';
import { buildGoal, goalToDraft } from '@/utils/goals';

type GoalsContextValue = {
  goals: Goal[];
  isReady: boolean;
  usesApi: boolean;
  refreshGoals: () => Promise<void>;
  addGoal: (draft: GoalDraft, image?: PickedCover | null) => Promise<Goal>;
  updateGoal: (id: string, draft: GoalDraft, image?: PickedCover | null) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
};

const GoalsContext = createContext<GoalsContextValue | undefined>(undefined);

function refresh(goal: Goal): Goal {
  return buildGoal(goalToDraft(goal), goal.id);
}

async function loadCovers(): Promise<Record<string, string>> {
  const stored = await AsyncStorage.getItem(GOAL_COVERS_STORAGE_KEY);
  if (!stored) {
    return {};
  }

  try {
    const parsed = JSON.parse(stored) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function saveCovers(covers: Record<string, string>): Promise<void> {
  await AsyncStorage.setItem(GOAL_COVERS_STORAGE_KEY, JSON.stringify(covers));
}

function applyCovers(goals: Goal[], covers: Record<string, string>): Goal[] {
  return goals.map((goal) => ({
    ...goal,
    coverUri: covers[goal.id] ?? goal.coverUri ?? null,
  }));
}

async function loadLocalGoals(): Promise<Goal[]> {
  const stored = await AsyncStorage.getItem(GOALS_STORAGE_KEY);
  if (stored) {
    const parsed = JSON.parse(stored) as Goal[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(refresh);
    }
  }

  return mockGoals.map(refresh);
}

export function GoalsProvider({ children }: { children: ReactNode }) {
  const { apiUrl, isReady: settingsReady } = useSettings();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [usesApi, setUsesApi] = useState(false);

  useEffect(() => {
    if (!settingsReady) {
      return;
    }

    let mounted = true;

    (async () => {
      const covers = await loadCovers();

      if (isValidApiUrl(apiUrl)) {
        try {
          let remoteGoals = await fetchGoals(apiUrl);

          if (remoteGoals.length === 0) {
            const localGoals = await loadLocalGoals();
            const migrated: Goal[] = [];
            const migratedCovers = { ...covers };

            for (const localGoal of localGoals) {
              const created = await createRemoteGoal(apiUrl, goalToDraft(localGoal));
              if (localGoal.coverUri) {
                migratedCovers[created.id] = localGoal.coverUri;
              }
              migrated.push({ ...created, coverUri: localGoal.coverUri ?? null });
            }

            if (Object.keys(migratedCovers).length > 0) {
              await saveCovers(migratedCovers);
            }

            remoteGoals = migrated;
          }

          if (mounted) {
            setGoals(applyCovers(remoteGoals, await loadCovers()));
            setUsesApi(true);
            setIsReady(true);
          }

          return;
        } catch {
          // cai para o modo local
        }
      }

      const localGoals = await loadLocalGoals();
      if (mounted) {
        setGoals(applyCovers(localGoals, covers));
        setUsesApi(false);
        setIsReady(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [apiUrl, settingsReady]);

  const refreshGoals = useCallback(async () => {
    if (!usesApi || !isValidApiUrl(apiUrl)) {
      return;
    }

    try {
      const remoteGoals = await fetchGoals(apiUrl);
      const covers = await loadCovers();
      setGoals(applyCovers(remoteGoals, covers));
    } catch {
      // mantém lista atual
    }
  }, [apiUrl, usesApi]);

  useEffect(() => {
    if (!isReady || usesApi) {
      return;
    }

    AsyncStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals)).catch(() => undefined);
  }, [goals, isReady, usesApi]);

  const syncCover = useCallback(async (goalId: string, coverUri: string | null) => {
    const covers = await loadCovers();
    if (coverUri) {
      covers[goalId] = coverUri;
    } else {
      delete covers[goalId];
    }
    await saveCovers(covers);
  }, []);

  const addGoal = useCallback(
    async (draft: GoalDraft, image?: PickedCover | null) => {
      if (usesApi && isValidApiUrl(apiUrl)) {
        const created = await createRemoteGoal(apiUrl, { ...draft, coverUri: null });
        let coverUri = draft.coverUri;
        if (image) {
          coverUri = await storeGoalCover(created.id, image);
        }
        const goal = { ...created, coverUri: coverUri ?? null };
        await syncCover(created.id, goal.coverUri);
        setGoals((current) => [goal, ...current]);
        return goal;
      }

      const id = `goal-${Date.now()}`;
      let coverUri = draft.coverUri;
      if (image) {
        coverUri = await storeGoalCover(id, image);
      }
      const goal = buildGoal({ ...draft, coverUri }, id);
      setGoals((current) => [goal, ...current]);
      return goal;
    },
    [apiUrl, syncCover, usesApi],
  );

  const updateGoal = useCallback(
    async (id: string, draft: GoalDraft, image?: PickedCover | null) => {
      if (usesApi && isValidApiUrl(apiUrl)) {
        let coverUri = draft.coverUri;
        if (image) {
          coverUri = await storeGoalCover(id, image);
        }
        const updated = await updateRemoteGoal(apiUrl, id, { ...draft, coverUri });
        const goal = { ...updated, coverUri: coverUri ?? null };
        await syncCover(id, goal.coverUri);
        setGoals((current) => current.map((item) => (item.id === id ? goal : item)));
        return;
      }

      let coverUri = draft.coverUri;
      if (image) {
        coverUri = await storeGoalCover(id, image);
      }
      setGoals((current) => {
        const previous = current.find((item) => item.id === id);
        if (!coverUri && previous?.coverUri) {
          deleteGoalCover(previous.coverUri);
        }
        const goal = buildGoal({ ...draft, coverUri }, id);
        return current.map((item) => (item.id === id ? goal : item));
      });
    },
    [apiUrl, syncCover, usesApi],
  );

  const removeGoal = useCallback(
    async (id: string) => {
      if (usesApi && isValidApiUrl(apiUrl)) {
        await deleteRemoteGoal(apiUrl, id);
      }

      setGoals((current) => {
        const existing = current.find((item) => item.id === id);
        deleteGoalCover(existing?.coverUri ?? null);
        return current.filter((item) => item.id !== id);
      });

      const covers = await loadCovers();
      delete covers[id];
      await saveCovers(covers);
    },
    [apiUrl, usesApi],
  );

  const value = useMemo(
    () => ({ goals, isReady, usesApi, refreshGoals, addGoal, updateGoal, removeGoal }),
    [goals, isReady, usesApi, refreshGoals, addGoal, updateGoal, removeGoal],
  );

  return <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>;
}

export function useGoals(): GoalsContextValue {
  const context = useContext(GoalsContext);
  if (!context) {
    throw new Error('useGoals deve ser usado dentro de GoalsProvider');
  }
  return context;
}