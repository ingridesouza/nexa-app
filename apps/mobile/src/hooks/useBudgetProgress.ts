import { useQuery } from '@tanstack/react-query';

import { fetchBudgetProgress } from '../services/finance';

export function useBudgetProgress(month: string) {
  return useQuery({
    queryKey: ['budgets-progress', month],
    queryFn: () => fetchBudgetProgress(month),
  });
}
