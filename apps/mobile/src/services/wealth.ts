import type {
  BankDetail,
  InvestmentDetail,
  InvestmentInput,
  MoveKind,
  Wealth,
} from '../types/wealth';
import { api } from './api';

const BASE = '/api/v1/wealth';

export async function fetchWealth(month?: string): Promise<Wealth> {
  const response = await api.get<Wealth>(BASE, { params: month ? { month } : undefined });
  return response.data;
}

export async function fetchBank(name: string, month?: string): Promise<BankDetail> {
  const response = await api.get<BankDetail>(`${BASE}/bank`, {
    params: month ? { name, month } : { name },
  });
  return response.data;
}

export async function fetchInvestment(id: string): Promise<InvestmentDetail> {
  const response = await api.get<InvestmentDetail>(`${BASE}/investments/${id}`);
  return response.data;
}

// Every change answers with the new totals.
export type WealthChange =
  | { type: 'create'; data: InvestmentInput }
  | { type: 'update'; id: string; data: Partial<InvestmentInput> }
  | { type: 'remove'; id: string }
  | { type: 'move'; id: string; kind: MoveKind; amount: string; category: string | null }
  | { type: 'undo'; moveId: string }
  | { type: 'line'; lineId: string; investment: string; category: string | null }
  | { type: 'goal'; months?: number; amount?: string };

export async function changeWealth(change: WealthChange): Promise<Wealth> {
  switch (change.type) {
    case 'create':
      return (await api.post<Wealth>(`${BASE}/investments`, change.data)).data;
    case 'update':
      return (await api.patch<Wealth>(`${BASE}/investments/${change.id}`, change.data)).data;
    case 'remove':
      return (await api.delete<Wealth>(`${BASE}/investments/${change.id}`)).data;
    case 'move': {
      const { id, kind, amount, category } = change;
      const body = { kind, amount, category };
      return (await api.post<Wealth>(`${BASE}/investments/${id}/moves`, body)).data;
    }
    case 'undo':
      return (await api.delete<Wealth>(`${BASE}/moves/${change.moveId}`)).data;
    case 'line': {
      const body = { investment: change.investment, category: change.category };
      return (await api.post<Wealth>(`${BASE}/lines/${change.lineId}`, body)).data;
    }
    case 'goal': {
      const body = change.months ? { months: change.months } : { amount: change.amount };
      return (await api.put<Wealth>(`${BASE}/reserve-goal`, body)).data;
    }
  }
}
