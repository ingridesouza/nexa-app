import type { Insights } from '../types/insights';
import { formatCurrencyBRL } from './formatCurrencyBRL';
import { monthName, monthTitle } from './month';

export type Highlight = {
  id: string;
  text: string;
  /** What is written for the user in the conversation when they tap it. */
  prompt: string;
};

// Small differences are noise, not something worth pointing out.
const RELEVANT_DIFFERENCE = 30;

/** Observations drawn only from the user's own numbers. */
export function buildHighlights(data: Insights): Highlight[] {
  const month = monthName(data.month);
  const fullMonth = monthTitle(data.month).toLowerCase();
  const list: Highlight[] = [];

  if (data.uncategorized_count > 0) {
    const many = data.uncategorized_count > 1;
    list.push({
      id: 'uncategorized',
      text: `${data.uncategorized_count} ${many ? 'movimentações' : 'movimentação'} de ${month} ${
        many ? 'estão' : 'está'
      } sem categoria. Posso organizar.`,
      prompt: `Organize por categoria minhas movimentações de ${fullMonth}.`,
    });
  }

  const rising = data.categories
    .filter((item) => item.average !== null && Number(item.average) > 0)
    .map((item) => ({ item, extra: Number(item.spent) - Number(item.average) }))
    .filter(({ extra }) => extra >= RELEVANT_DIFFERENCE)
    .sort((a, b) => b.extra - a.extra)[0];
  if (rising) {
    list.push({
      id: 'rising',
      text: `${rising.item.name} ficou ${formatCurrencyBRL(rising.extra)} acima do seu costume em ${month}.`,
      prompt: `Por que gastei mais com ${rising.item.name} em ${fullMonth}?`,
    });
  }

  if (data.recurring.length > 0) {
    const total = data.recurring.reduce((sum, item) => sum + Number(item.amount), 0);
    const many = data.recurring.length > 1;
    list.push({
      id: 'recurring',
      text: `${data.recurring.length} ${many ? 'cobranças se repetem' : 'cobrança se repete'}: ${formatCurrencyBRL(total)} por mês.`,
      prompt: 'Quais cobranças se repetem todo mês e quais posso cortar?',
    });
  }

  if (list.length === 0 && data.biggest) {
    list.push({
      id: 'biggest',
      text: `Seu maior gasto em ${month} foi ${data.biggest.title}, ${formatCurrencyBRL(data.biggest.amount)}.`,
      prompt: `Onde posso economizar olhando meus gastos de ${fullMonth}?`,
    });
  }

  return list.slice(0, 3);
}
