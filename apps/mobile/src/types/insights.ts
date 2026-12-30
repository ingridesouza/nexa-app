export type MovementSummary = {
  id: string;
  title: string;
  category: string | null;
  kind: 'INCOME' | 'EXPENSE';
  amount: string;
  /** "2026-03-01" */
  date: string;
};

export type CategorySpending = {
  category_id: string | null;
  name: string;
  spent: string;
  count: number;
  /** Monthly average of the earlier months, when there is any. */
  average: string | null;
};

export type Insights = {
  /** "2026-03" */
  month: string;
  /** Months that have movements, newest first. */
  months: string[];
  count: number;
  uncategorized_count: number;
  income_total: string;
  expense_total: string;
  net_total: string;
  average_expense: string | null;
  series: { month: string; income: string; expense: string }[];
  categories: CategorySpending[];
  places: { name: string; total: string; count: number }[];
  recurring: { name: string; amount: string; months: number; day: number }[];
  biggest: MovementSummary | null;
  recent: MovementSummary[];
};
