import type {
  Account,
  AccountRole,
  AccountType,
  Budget,
  BudgetProgress,
  Category,
  DecisionResponse,
  MonthSummary,
  Transaction,
} from '../types/finance';
import { api } from './api';

export async function fetchAccounts(): Promise<Account[]> {
  const response = await api.get<Account[]>('/api/v1/accounts');
  return response.data;
}

export type CreateAccountPayload = {
  name: string;
  institution: string;
  role: AccountRole;
  type: AccountType;
};

export async function createAccount(payload: CreateAccountPayload): Promise<Account> {
  const response = await api.post<Account>('/api/v1/accounts', payload);
  return response.data;
}

export async function fetchMonthSummary(): Promise<MonthSummary> {
  const response = await api.get<MonthSummary>('/api/v1/summary/month');
  return response.data;
}

export type FetchTransactionsParams = {
  kind?: 'INCOME' | 'EXPENSE';
  month?: string;
};

export async function fetchTransactions(params: FetchTransactionsParams = {}): Promise<Transaction[]> {
  const response = await api.get<Transaction[]>('/api/v1/transactions', {
    params: {
      ...(params.kind ? { kind: params.kind } : {}),
      ...(params.month ? { month: params.month } : {}),
    },
  });
  return response.data;
}

export async function fetchCategories(kind?: 'INCOME' | 'EXPENSE'): Promise<Category[]> {
  const response = await api.get<Category[]>('/api/v1/categories', {
    params: kind ? { kind } : undefined,
  });
  return response.data;
}

export type CreateTransactionPayload = {
  kind: 'INCOME' | 'EXPENSE';
  amount: string;
  category?: string | null;
  occurred_at?: string;
  note?: string;
  /** Saves even when the server says it looks repeated. */
  confirm_duplicate?: boolean;
};

export async function createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
  const response = await api.post<Transaction>('/api/v1/transactions', payload);
  return response.data;
}

export async function setTransactionCategory(
  transactionId: string,
  categoryId: string,
  applyToSimilar: boolean,
): Promise<{ updated: number }> {
  const response = await api.post<{ updated: number }>(
    `/api/v1/transactions/${transactionId}/category`,
    { category: categoryId, apply_to_similar: applyToSimilar },
  );
  return response.data;
}

export async function updateTransaction(
  id: string,
  payload: { note?: string; amount?: string; occurred_at?: string },
): Promise<void> {
  await api.patch(`/api/v1/transactions/${id}`, payload);
}

export async function deleteTransaction(transactionId: string): Promise<void> {
  await api.delete(`/api/v1/transactions/${transactionId}`);
}

export async function fetchBudgetProgress(month?: string): Promise<BudgetProgress> {
  const response = await api.get<BudgetProgress>('/api/v1/budgets/progress', {
    params: month ? { month } : undefined,
  });
  return response.data;
}

export async function fetchBudgets(month?: string): Promise<Budget[]> {
  const response = await api.get<Budget[]>('/api/v1/budgets', {
    params: month ? { month } : undefined,
  });
  return response.data;
}

export type UpsertBudgetPayload = {
  category_id: string | null;
  month: string;
  limit_amount: string;
};

export async function upsertBudget(payload: UpsertBudgetPayload): Promise<Budget> {
  const response = await api.post<Budget>('/api/v1/budgets', payload);
  return response.data;
}

export type DecisionPayload = {
  amount: string;
  month?: string;
  category_id?: string | null;
};

export async function checkDecision(payload: DecisionPayload): Promise<DecisionResponse> {
  const response = await api.post<DecisionResponse>('/api/v1/decision/check', payload);
  return response.data;
}
