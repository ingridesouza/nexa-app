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
  /** Purchases still being paid in parts. */
  installments: { name: string; amount: string; current: number; total: number }[];
  upcoming: {
    month: string;
    recurring_total: string;
    installments_total: string;
    committed: string;
    income: string | null;
    income_source: 'declared' | 'average' | null;
    free: string | null;
    /** Already written down for that month; counted in `committed`. */
    planned: {
      id: string;
      name: string;
      amount: string;
      date: string;
      set_aside: boolean;
    }[];
  };
  /** Only for the month that is running. */
  pace: {
    through: string;
    left: string;
    per_day: string;
    days_left: number;
    last_day: number;
    to_come: string;
    runs_out_day: number | null;
    next_bill: { name: string; amount: string; day: number } | null;
  } | null;
  alerts: {
    type: 'duplicate' | 'increase';
    name: string;
    amount: string;
    previous: string | null;
    times: number;
    date: string;
  }[];
  weeks: { label: string; spent: string }[];
  accounts: { name: string; type: string; spent: string; count: number }[];
  /** Places still without a category, the costliest first. */
  to_review: { id: string; name: string; channel: string; count: number; total: string }[];
  biggest: MovementSummary | null;
  recent: MovementSummary[];
};
