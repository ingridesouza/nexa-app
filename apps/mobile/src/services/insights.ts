import type { Insights } from '../types/insights';
import { api } from './api';

export async function fetchInsights(month?: string): Promise<Insights> {
  const response = await api.get<Insights>('/api/v1/summary/insights', {
    params: month ? { month } : undefined,
  });
  return response.data;
}
