import type { MaterialIcons } from '@expo/vector-icons';

import type { FinancialGoal, ReminderFrequency } from '../../types/user';

type Option<T> = {
  value: T;
  label: string;
  description: string;
  icon: keyof typeof MaterialIcons.glyphMap;
};

export const GOAL_OPTIONS: Option<FinancialGoal>[] = [
  { value: 'save', label: 'Guardar dinheiro', description: 'Fazer sobrar no fim do mês', icon: 'savings' },
  { value: 'debt', label: 'Sair das dívidas', description: 'Respirar aliviado de novo', icon: 'money-off' },
  { value: 'organize', label: 'Organizar os gastos', description: 'Saber pra onde o dinheiro vai', icon: 'list-alt' },
  { value: 'invest', label: 'Começar a investir', description: 'Fazer o dinheiro render', icon: 'trending-up' },
  { value: 'other', label: 'Outra coisa', description: 'Ainda estou descobrindo', icon: 'explore' },
];

export const FREQUENCY_OPTIONS: Option<ReminderFrequency>[] = [
  { value: 'daily', label: 'De pertinho', description: 'Todo dia', icon: 'notifications-active' },
  { value: 'weekly', label: 'Na medida', description: 'Toda semana', icon: 'view-week' },
  { value: 'monthly', label: 'Só o essencial', description: 'Um resumo por mês', icon: 'calendar-today' },
];

export const INCOME_PRESETS = [1500, 3000, 5000, 8000, 12000, 20000];

export const INCOME_STEP = 500;

export const INCOME_HINT_BY_GOAL: Record<FinancialGoal, string> = {
  save: 'Boa! Para saber quanto dá pra guardar, me conta mais ou menos quanto entra.',
  debt: 'Vamos sair dessa juntos. Mais ou menos quanto entra por mês?',
  organize: 'Ótimo começo. Um valor aproximado já ajuda bastante.',
  invest: 'Bora fazer render. Um valor aproximado já ajuda bastante.',
  other: 'Combinado. Um valor aproximado já ajuda bastante.',
};

export const SUMMARY_BY_GOAL: Record<FinancialGoal, string> = {
  save: 'Seu foco é guardar. O primeiro passo é registrar o que entra e o que sai.',
  debt: 'Seu foco é sair das dívidas. Enxergar os gastos é o primeiro passo.',
  organize: 'Seu foco é organizar. Cada lançamento deixa o mapa mais claro.',
  invest: 'Seu foco é investir. Primeiro vamos descobrir quanto sobra.',
  other: 'Vamos descobrir juntos o que faz sentido pra você.',
};
