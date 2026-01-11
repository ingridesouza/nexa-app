import { useQuery } from '@tanstack/react-query';

import { fetchBudgetProgress } from '../services/finance';
import { getOfflineBudgets } from '../storage/budgets';
import type { BudgetCategoryProgress, BudgetProgressResponse } from '../types/finance';

const toNumber = (value?: string | number) => {
  const parsed = typeof value === 'string' ? Number(value) : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toDecimalString = (value: number) => value.toFixed(2);

const createCategory = (data: {
  category_id: string;
  name: string;
  spent: number;
  limit: number;
}): BudgetCategoryProgress => {
  const percent = data.limit > 0 ? Math.round((data.spent / data.limit) * 100) : 0;
  const remaining = data.limit - data.spent;
  return {
    category_id: data.category_id,
    name: data.name,
    spent: toDecimalString(data.spent),
    limit: toDecimalString(data.limit),
    percent_used: percent,
    remaining: toDecimalString(Math.max(remaining, 0)),
  };
};

const buildTotals = (categories: BudgetCategoryProgress[]) => {
  const totalSpent = categories.reduce((acc, item) => acc + toNumber(item.spent), 0);
  const totalLimit = categories.reduce((acc, item) => acc + toNumber(item.limit), 0);
  const remaining = Math.max(totalLimit - totalSpent, 0);
  return {
    spent: toDecimalString(totalSpent),
    limit: toDecimalString(totalLimit),
    remaining: toDecimalString(remaining),
  };
};

const buildFromOfflineBudgets = async (month: string): Promise<BudgetProgressResponse | null> => {
  const budgets = await getOfflineBudgets(month);
  if (budgets.length === 0) {
    return null;
  }

  const categories = budgets.map((budget) =>
    createCategory({
      category_id: budget.category_id ?? budget.id,
      name: budget.category_name || 'Categoria',
      spent: 0,
      limit: toNumber(budget.limit_amount),
    }),
  );

  return {
    month,
    totals: buildTotals(categories),
    categories,
    uncategorized: {
      spent: '0.00',
      limit: null,
      percent_used: null,
      remaining: null,
    },
  };
};

const buildMockProgress = (month: string): BudgetProgressResponse => {
  const categories = [
    createCategory({ category_id: 'housing', name: 'Moradia', spent: 1300, limit: 2000 }),
    createCategory({ category_id: 'food', name: 'Alimentação', spent: 540, limit: 900 }),
    createCategory({ category_id: 'transport', name: 'Transporte', spent: 320, limit: 800 }),
  ];

  return {
    month,
    totals: buildTotals(categories),
    categories,
    uncategorized: {
      spent: '0.00',
      limit: null,
      percent_used: null,
      remaining: null,
    },
  };
};

export function useBudgetProgress(month: string) {
  return useQuery({
    queryKey: ['budgets-progress', month],
    queryFn: async () => {
      try {
        return await fetchBudgetProgress(month);
      } catch {
        const offline = await buildFromOfflineBudgets(month);
        return offline ?? buildMockProgress(month);
      }
    },
  });
}
