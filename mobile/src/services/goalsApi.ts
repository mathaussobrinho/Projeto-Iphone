import { apiFetch } from '@/services/apiFetch';
import type { Goal, GoalDraft } from '@/types';
import { normalizeApiUrl } from '@/utils/apiUrl';

export type GoalUpsertPayload = GoalDraft;

async function parseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) {
      return body.error;
    }
  } catch {
    // ignore
  }

  return `O servidor respondeu com status ${response.status}.`;
}

function draftToPayload(draft: GoalUpsertPayload) {
  return {
    name: draft.name,
    description: draft.description,
    category: draft.category,
    unit: draft.unit,
    targetValue: draft.targetValue,
    currentValue: draft.currentValue,
    startDate: draft.startDate,
    endDate: draft.endDate,
    coverUri: draft.coverUri,
  };
}

export async function fetchGoals(apiUrl: string): Promise<Goal[]> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/goals`);

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as Goal[];
}

export async function createGoal(apiUrl: string, draft: GoalUpsertPayload): Promise<Goal> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/goals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draftToPayload(draft)),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as Goal;
}

export async function updateGoal(
  apiUrl: string,
  id: string,
  draft: GoalUpsertPayload,
): Promise<Goal> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/goals/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draftToPayload(draft)),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as Goal;
}

export async function deleteGoal(apiUrl: string, id: string): Promise<void> {
  const base = normalizeApiUrl(apiUrl);
  const response = await apiFetch(`${base}/api/goals/${id}`, { method: 'DELETE' });

  if (!response.ok && response.status !== 404) {
    throw new Error(await parseError(response));
  }
}