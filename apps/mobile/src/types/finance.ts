export type AccountRole = 'PF' | 'PJ';
export type AccountType = 'CHECKING' | 'CREDIT_CARD' | 'RESERVE';

export type Account = {
  id: string;
  name: string;
  institution: string;
  role: AccountRole;
  type: AccountType;
  is_active: boolean;
};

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
  /** "Pix enviado", "Débito"... when the bank says. */
  channel?: string;
  occurred_at: string;
  note?: string;
  /** Moves between the person's own money are not spending. */
  nature?: string;
  /** Said to be going to savings or to another account of theirs. */
  set_aside?: boolean;
  /** It is a statement line, not something written down by hand. */
  from_bank?: boolean;
};

export type MonthSummary = {
  income_total: string;
  expense_total: string;
  net_total: string;
};

export type Budget = {
  id: string;
  category_id: string | null;
  category_name: string;
  month: string;
  limit_amount: string;
};

export type BudgetProgressCategory = {
  category_id: string;
  name: string;
  spent: string;
  limit: string;
  percent_used: number;
  remaining: string;
};

export type BudgetProgress = {
  month: string;
  totals: {
    spent: string;
    limit: string;
    remaining: string;
  };
  categories: BudgetProgressCategory[];
  uncategorized: {
    spent: string;
    limit: string | null;
    percent_used: number | null;
    remaining: string | null;
  };
};

export type BudgetCategoryProgress = BudgetProgressCategory;
export type BudgetProgressResponse = BudgetProgress;

export type DecisionResponse = {
  can_spend: boolean;
  verdict: 'fits' | 'tight' | 'no' | 'unknown';
  /** What the answer is made of; missing when the income is not known. */
  basis: {
    income: string;
    income_source: 'declared' | 'average';
    spent: string;
    to_come: string;
    free: string;
    after: string;
    days_left: number;
    per_day_after: string;
  } | null;
  title: string;
  message: string;
  details?: {
    spent: string;
    limit: string;
    after: string;
  };
};
