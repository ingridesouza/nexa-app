export type Category = {
  id: string;
  name: string;
  kind: 'INCOME' | 'EXPENSE';
  icon?: string;
  is_default: boolean;
};

export type Transaction = {
  id: string;
  kind: 'INCOME' | 'EXPENSE';
  amount: string;
  category: string | null;
  category_name: string;
  occurred_at: string;
  note?: string;
};

export type MonthSummary = {
  income_total: string;
  expense_total: string;
  net_total: string;
};
