import AsyncStorage from '@react-native-async-storage/async-storage';

export type OfflineBudget = {
  id: string;
  category_id: string | null;
  category_name: string;
  month: string;
  limit_amount: string;
};

const STORAGE_KEY = 'nexa_offline_budgets';

function buildId(month: string, categoryId: string | null) {
  return `${month}:${categoryId ?? 'uncategorized'}`;
}

export async function getOfflineBudgets(month: string): Promise<OfflineBudget[]> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return [];
  }
  try {
    const parsed = JSON.parse(stored) as OfflineBudget[];
    return parsed.filter((item) => item.month === month);
  } catch {
    return [];
  }
}

export async function upsertOfflineBudget(
  payload: Omit<OfflineBudget, 'id'>,
): Promise<OfflineBudget[]> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  let budgets: OfflineBudget[] = [];
  try {
    budgets = stored ? (JSON.parse(stored) as OfflineBudget[]) : [];
  } catch {
    budgets = [];
  }

  const id = buildId(payload.month, payload.category_id);
  const nextBudget: OfflineBudget = { ...payload, id };
  const index = budgets.findIndex((item) => item.id === id);
  if (index >= 0) {
    budgets[index] = nextBudget;
  } else {
    budgets.push(nextBudget);
  }

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(budgets));
  return budgets.filter((item) => item.month === payload.month);
}
