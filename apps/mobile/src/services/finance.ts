import type { Category, MonthSummary, Transaction } from '../types/finance';
import { api } from './api';

export async function fetchMonthSummary(): Promise<MonthSummary> {
  const response = await api.get<MonthSummary>('/api/v1/summary/month');
  return response.data;
}

export async function fetchTransactions(kind?: 'INCOME' | 'EXPENSE'): Promise<Transaction[]> {
  const response = await api.get<Transaction[]>('/api/v1/transactions', {
    params: kind ? { kind } : undefined,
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
};

export async function createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
  const response = await api.post<Transaction>('/api/v1/transactions', payload);
  return response.data;
}
