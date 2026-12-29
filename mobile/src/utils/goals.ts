import type { Goal, GoalDraft, GoalStatus } from '@/types';

const DAY_MS = 24 * 60 * 60 * 1000;

export function todayISO(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year || 1970, (month || 1) - 1, day || 1);
}

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export function formatISODate(value: string): string {
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) {
    return value;
  }
  return `${day}/${month}/${year}`;
}

export function formatLongDate(value: string): string {
  const date = parseISODate(value);
  const month = MONTHS[date.getMonth()];
  if (!month || Number.isNaN(date.getTime())) {
    return value;
  }
  return `${date.getDate()} de ${month} de ${date.getFullYear()}`;
}

export function splitISODate(value: string): { day: string; month: string; year: string } {
  const [year, month, day] = value.split('-');
  return {
    day: String(Number(day || '1')),
    month: String(Number(month || '1')),
    year: year || '',
  };
}

export function joinISODate(day: string, month: string, year: string): string | null {
  const dayNumber = Number(day);
  const monthNumber = Number(month);
  const yearNumber = Number(year);
  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 31) {
    return null;
  }
  if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    return null;
  }
  if (!Number.isInteger(yearNumber) || yearNumber < 2024 || yearNumber > 2100) {
    return null;
  }
  const date = new Date(yearNumber, monthNumber - 1, dayNumber);
  if (date.getMonth() !== monthNumber - 1) {
    return null;
  }
  return `${yearNumber}-${String(monthNumber).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
}

export function addDaysISO(days: number): string {
  const date = parseISODate(todayISO());
  date.setDate(date.getDate() + days);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

function daysBetween(from: Date, to: Date): number {
  return Math.ceil((to.getTime() - from.getTime()) / DAY_MS);
}

export function buildGoal(draft: GoalDraft, id: string): Goal {
  const targetValue = Math.max(draft.targetValue, 0);
  const currentValue = Math.max(draft.currentValue, 0);
  const remainingValue = Math.max(targetValue - currentValue, 0);
  const percentComplete =
    targetValue === 0 ? 0 : Math.min(100, Math.round((currentValue / targetValue) * 100));
  const today = parseISODate(todayISO());
  const end = parseISODate(draft.endDate);
  const start = parseISODate(draft.startDate);
  const daysRemaining = Math.max(0, daysBetween(today, end));
  const dailyNeeded = daysRemaining > 0 ? remainingValue / daysRemaining : remainingValue;
  const elapsed = Math.max(1, daysBetween(start, today));
  const pace = currentValue / elapsed;
  let projectedCompletion = draft.endDate;
  if (remainingValue === 0) {
    projectedCompletion = todayISO();
  } else if (pace > 0) {
    const finish = new Date(today);
    finish.setDate(finish.getDate() + Math.ceil(remainingValue / pace));
    const local = new Date(finish.getTime() - finish.getTimezoneOffset() * 60 * 1000);
    projectedCompletion = local.toISOString().slice(0, 10);
  }

  let status: GoalStatus = 'Em andamento';
  if (targetValue > 0 && currentValue >= targetValue) {
    status = 'Concluída';
  } else if (daysRemaining === 0) {
    status = 'Atrasada';
  }

  return {
    id,
    name: draft.name.trim(),
    description: draft.description.trim(),
    category: draft.category,
    unit: draft.unit.trim() || 'unidades',
    startValue: 0,
    targetValue,
    currentValue,
    startDate: draft.startDate,
    endDate: draft.endDate,
    status,
    coverUri: draft.coverUri,
    remainingValue,
    percentComplete,
    daysRemaining,
    dailyNeeded,
    weeklyNeeded: dailyNeeded * 7,
    projectedCompletion,
  };
}

export function goalToDraft(goal: Goal): GoalDraft {
  return {
    name: goal.name,
    description: goal.description,
    category: goal.category,
    unit: goal.unit,
    targetValue: goal.targetValue,
    currentValue: goal.currentValue,
    startDate: goal.startDate,
    endDate: goal.endDate,
    coverUri: goal.coverUri,
  };
}

export function formatGoalValue(value: number, unit: string): string {
  if (unit === 'BRL') {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  const digits = Number.isInteger(value) ? 0 : 1;
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} ${unit}`;
}
