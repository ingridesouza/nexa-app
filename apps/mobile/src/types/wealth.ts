export type InvestmentType = 'PIGGY' | 'FIXED' | 'FUND' | 'TREASURY' | 'SAVINGS' | 'OTHER';
export type MoveKind = 'DEPOSIT' | 'WITHDRAWAL';
export type Access = 'NOW' | 'DAYS' | 'LOCKED';

export type EvolutionPoint = { date: string; total: string };

export type InvestmentGoal = {
  amount: string;
  date: string | null;
  missing: string;
  percent: number;
  reached: boolean;
  /** The goal reached before this one. */
  previous: string | null;
  /** Sizes to offer once this one is reached. */
  next: string[];
  overdue: boolean;
  monthly: string | null;
};

export type Investment = {
  id: string;
  name: string;
  institution: string;
  type: InvestmentType;
  type_label: string;
  is_reserve: boolean;
  balance: string;
  balance_on: string;
  stale: boolean;
  access: Access | '';
  access_label: string | null;
  goal_amount: string | null;
  goal_on: string | null;
  goal: InvestmentGoal | null;
  earned_12m: string;
};

export type InvestmentDetail = Investment & {
  evolution: EvolutionPoint[];
  moves: ReserveMove[];
};

export type InvestmentInput = {
  name: string;
  institution: string;
  type: InvestmentType;
  is_reserve: boolean;
  balance: string;
  access: Access | '';
  goal_amount: string | null;
  goal_on: string | null;
  /** The new balance fixes a typing mistake, so it is not a gain. */
  correction?: boolean;
};

export type Arrival = { monthly: string; months: number; month: string };

export type ReservePlan = {
  options: { months: number; monthly: string }[];
  pace: Arrival | null;
  spare: Arrival | null;
};

export type ReserveMove = {
  id: string;
  kind: MoveKind;
  amount: string;
  date: string;
  investment: string;
  category: string | null;
  note: string;
};

export type Reserve = {
  plan: ReservePlan | null;
  not_at_once: string;
  unknown_access: number;
  months: number;
  target: string | null;
  target_source: 'chosen' | 'months' | null;
  monthly_expense: string | null;
  saved: string;
  missing: string | null;
  percent: number | null;
  reached: boolean;
  /** Goals already met, smallest first; `months` is null for a value of one's own. */
  achieved: { months: number | null; amount: string }[];
  /** The chosen goal was met and `target` is already the next size. */
  advanced: boolean;
  active_months: number | null;
  covers_months: string | null;
  places: number;
  withdrawn_12m: string;
  deposited_12m: string;
  withdrawals_by_category: { name: string; total: string; count: number }[];
  moves: ReserveMove[];
};

export type BankAccount = {
  id: string;
  type: 'CHECKING' | 'CREDIT_CARD' | 'RESERVE';
  ending: string | null;
  spent: string;
  received: string;
  balance: string | null;
  balance_on: string | null;
};

export type Bank = {
  name: string;
  month: string;
  accounts: BankAccount[];
  invested: string;
};

export type PendingLine = {
  id: string;
  description: string;
  kind: MoveKind;
  amount: string;
  date: string;
  institution: string | null;
  suggested: string | null;
};

export type Wealth = {
  total: string;
  earned_12m: string;
  evolution: EvolutionPoint[];
  reserve_evolution: EvolutionPoint[];
  /** Only after a deposit or withdrawal: whether the balance moved. */
  applied?: boolean;
  investments: Investment[];
  by_bank: { name: string; total: string; percent: number }[];
  reserve: Reserve;
  banks: Bank[];
  pending_count: number;
  pending_lines: PendingLine[];
};

export type BankMovement = {
  id: string;
  account_id: string;
  title: string;
  category: string | null;
  kind: 'INCOME' | 'EXPENSE';
  amount: string;
  date: string;
  is_transfer: boolean;
};

export type BankDetail = Bank & {
  months: string[];
  investments: Investment[];
  movements: BankMovement[];
};
