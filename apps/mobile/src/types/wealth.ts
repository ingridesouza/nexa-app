export type InvestmentType = 'PIGGY' | 'FIXED' | 'FUND' | 'TREASURY' | 'SAVINGS' | 'OTHER';
export type MoveKind = 'DEPOSIT' | 'WITHDRAWAL';

export type Investment = {
  id: string;
  name: string;
  institution: string;
  type: InvestmentType;
  type_label: string;
  is_reserve: boolean;
  balance: string;
  balance_on: string;
};

export type InvestmentInput = {
  name: string;
  institution: string;
  type: InvestmentType;
  is_reserve: boolean;
  balance: string;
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
  months: number;
  target: string | null;
  target_source: 'chosen' | 'months' | null;
  monthly_expense: string | null;
  saved: string;
  missing: string | null;
  percent: number | null;
  reached: boolean;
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
};

export type Wealth = {
  total: string;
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
