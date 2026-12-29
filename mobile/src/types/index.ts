export type MessageRole = 'user' | 'assistant';

export type ChatMessage = {
  id: string;
  role: MessageRole;
  text: string;
  createdAt: string;
  simulated: boolean;
};

export type GoalCategory =
  | 'Financeira'
  | 'Saúde'
  | 'Atividade física'
  | 'Profissional'
  | 'Estudos'
  | 'Pessoal'
  | 'Personalizada';

export type GoalStatus = 'Em andamento' | 'Atrasada' | 'Concluída';

export type Goal = {
  id: string;
  name: string;
  description: string;
  category: GoalCategory;
  unit: string;
  startValue: number;
  targetValue: number;
  currentValue: number;
  startDate: string;
  endDate: string;
  status: GoalStatus;
  coverUri: string | null;
  remainingValue: number;
  percentComplete: number;
  daysRemaining: number;
  dailyNeeded: number;
  weeklyNeeded: number;
  projectedCompletion: string;
};

export type GoalDraft = {
  name: string;
  description: string;
  category: GoalCategory;
  unit: string;
  targetValue: number;
  currentValue: number;
  startDate: string;
  endDate: string;
  coverUri: string | null;
};

export type FinanceSummary = {
  balance: number;
  /** Total do mês: manual + contas a receber (CR) com vencimento neste mês. */
  incomeMonth: number;
  /** Salário/outras entradas fora do CR (valor editável no card). */
  incomeManualMonth: number;
  expenseMonth: number;
  savedMonth: number;
  remainingMonth: number;
  receivableMonth: number;
};

export type ReceivableKind = 'installments' | 'recurring' | 'oneTime';

export type AccountReceivable = {
  id: string;
  title: string;
  kind: ReceivableKind;
  amount: number;
  dayOfMonth: number;
  totalInstallments: number | null;
  paidInstallments: number;
  firstDueDate: string;
  endDate: string | null;
  expectedDate: string | null;
  isSettled: boolean;
  isActive: boolean;
  nextDueDate: string | null;
  remainingInstallments: number | null;
  progressLabel: string;
  lastPaymentRecordedOn: string | null;
  canRegisterPayment: boolean;
};

export type FinancialTransaction = {
  id: string;
  title: string;
  category: string;
  amount: number;
  type: 'income' | 'expense' | 'saving';
  date: string;
};

export type FixedExpense = {
  id: string;
  title: string;
  amount: number;
};

export type FinanceSummaryField = 'balance' | 'incomeMonth' | 'savedMonth';

export type Activity = {
  id: string;
  name: string;
  type: string;
  durationMinutes: number;
  distanceKm?: number;
  calories?: number;
  date: string;
};

export type Habit = {
  id: string;
  name: string;
  frequencyLabel: string;
  weeklyTarget: number;
  weeklyDone: number;
  streakDays: number;
  completedToday: boolean;
};

export type WorkoutMenuOption = {
  workoutType: string;
  label: string;
  requiresDistance: boolean;
  selected: boolean;
  sortOrder: number | null;
};

export type DailyWorkoutSlot = {
  workoutType: string;
  label: string;
  completedToday: boolean;
  distanceKm: number | null;
  activityId: string | null;
  requiresDistance: boolean;
  weeklyDone: number | null;
  weeklyTarget: number | null;
};
