import AsyncStorage from '@react-native-async-storage/async-storage';

type CategoryKind = 'INCOME' | 'EXPENSE';

type RecentCategoriesStore = {
  INCOME: string[];
  EXPENSE: string[];
};

const STORAGE_KEY = 'nexa_recent_categories';
const MAX_RECENTS = 6;

const defaultStore: RecentCategoriesStore = { INCOME: [], EXPENSE: [] };

async function readStore(): Promise<RecentCategoriesStore> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return { ...defaultStore };
  }
  try {
    const parsed = JSON.parse(stored) as Partial<RecentCategoriesStore>;
    return {
      INCOME: Array.isArray(parsed.INCOME) ? parsed.INCOME : [],
      EXPENSE: Array.isArray(parsed.EXPENSE) ? parsed.EXPENSE : [],
    };
  } catch {
    return { ...defaultStore };
  }
}

export async function getRecentCategoryIds(kind: CategoryKind): Promise<string[]> {
  const store = await readStore();
  return store[kind] ?? [];
}

export async function addRecentCategoryId(kind: CategoryKind, id: string): Promise<string[]> {
  const store = await readStore();
  const list = store[kind] ?? [];
  const next = [id, ...list.filter((item) => item !== id)].slice(0, MAX_RECENTS);
  const updated: RecentCategoriesStore = { ...store, [kind]: next };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return next;
}
