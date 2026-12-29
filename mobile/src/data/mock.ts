import type {
  Activity,
  ChatMessage,
  FinanceSummary,
  FinancialTransaction,
  Goal,
  Habit,
} from '@/types';

export const mockConversation: ChatMessage[] = [
  {
    id: 'msg-1',
    role: 'assistant',
    text: 'Olá. Esta conversa é uma demonstração da Fase 1. A inteligência artificial ainda não está ligada, então eu não consulto seus dados reais.',
    createdAt: '2026-12-18T09:00:00',
    simulated: true,
  },
  {
    id: 'msg-2',
    role: 'user',
    text: 'Como está minha meta de economia?',
    createdAt: '2026-12-18T09:01:00',
    simulated: true,
  },
  {
    id: 'msg-3',
    role: 'assistant',
    text: 'A missão de comprar o carro está em R$ 16.800 de R$ 60.000. Esse número vem das metas salvas no aparelho, não de uma estimativa da conversa.',
    createdAt: '2026-12-18T09:01:10',
    simulated: true,
  },
];

export const mockGoals: Goal[] = [
  {
    id: 'goal-1',
    name: 'Comprar o carro',
    description: 'Juntar R$ 60.000 para comprar o carro.',
    category: 'Financeira',
    unit: 'BRL',
    startValue: 0,
    targetValue: 60000,
    currentValue: 16800,
    startDate: '2026-12-01',
    endDate: '2027-01-31',
    status: 'Em andamento',
    coverUri: null,
    remainingValue: 43200,
    percentComplete: 28,
    daysRemaining: 44,
    dailyNeeded: 981.82,
    weeklyNeeded: 6872.73,
    projectedCompletion: '2027-02-12',
  },
  {
    id: 'goal-2',
    name: 'Treinar 4 vezes por semana',
    description: 'Manter frequência semanal de atividade física.',
    category: 'Atividade física',
    unit: 'treinos',
    startValue: 0,
    targetValue: 32,
    currentValue: 9,
    startDate: '2026-12-01',
    endDate: '2027-01-31',
    status: 'Atrasada',
    coverUri: null,
    remainingValue: 23,
    percentComplete: 28,
    daysRemaining: 44,
    dailyNeeded: 0.52,
    weeklyNeeded: 3.66,
    projectedCompletion: '2027-02-20',
  },
];

export const mockFinanceSummary: FinanceSummary = {
  incomeManualMonth: 0,
  balance: 12450.32,
  incomeMonth: 8200,
  expenseMonth: 4130.4,
  savedMonth: 2100,
  remainingMonth: 8200 - 4130.4 - 2100,
  receivableMonth: 0,
};

export const mockTransactions: FinancialTransaction[] = [
  {
    id: 'tx-1',
    title: 'Salário',
    category: 'Receita',
    amount: 8200,
    type: 'income',
    date: '2026-12-05',
  },
  {
    id: 'tx-2',
    title: 'Aluguel',
    category: 'Moradia',
    amount: -2200,
    type: 'expense',
    date: '2026-12-06',
  },
  {
    id: 'tx-3',
    title: 'Aporte na reserva',
    category: 'Economia',
    amount: -2100,
    type: 'saving',
    date: '2026-12-07',
  },
  {
    id: 'tx-4',
    title: 'Mercado',
    category: 'Alimentação',
    amount: -486.9,
    type: 'expense',
    date: '2026-12-12',
  },
];

export const mockActivities: Activity[] = [
  {
    id: 'act-1',
    name: 'Musculação',
    type: 'Academia',
    durationMinutes: 62,
    calories: 410,
    date: '2026-12-16',
  },
  {
    id: 'act-2',
    name: 'Corrida leve',
    type: 'Corrida',
    durationMinutes: 34,
    distanceKm: 5.2,
    calories: 360,
    date: '2026-12-14',
  },
];

export const mockHabits: Habit[] = [
  {
    id: 'habit-1',
    name: 'Treinar',
    frequencyLabel: '4 vezes por semana',
    weeklyTarget: 4,
    weeklyDone: 2,
    streakDays: 1,
    completedToday: false,
  },
  {
    id: 'habit-2',
    name: 'Beber água',
    frequencyLabel: 'Todos os dias',
    weeklyTarget: 7,
    weeklyDone: 5,
    streakDays: 5,
    completedToday: true,
  },
  {
    id: 'habit-3',
    name: 'Revisar gastos',
    frequencyLabel: '3 vezes por semana',
    weeklyTarget: 3,
    weeklyDone: 1,
    streakDays: 0,
    completedToday: false,
  },
];

export const mockTodayTasks = [
  'Registrar o treino de hoje',
  'Atualizar o progresso da reserva',
  'Conferir gastos da semana',
];
