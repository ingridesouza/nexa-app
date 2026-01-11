import { useEffect, useState } from 'react';

import { addRecentCategoryId, getRecentCategoryIds } from '../storage/recentCategories';

type CategoryKind = 'INCOME' | 'EXPENSE';

type RecentCategoriesState = {
  recentIds: string[];
  isLoading: boolean;
  addRecent: (id: string) => Promise<void>;
  reload: () => Promise<void>;
};

export function useRecentCategories(kind: CategoryKind): RecentCategoriesState {
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    const ids = await getRecentCategoryIds(kind);
    setRecentIds(ids);
    setIsLoading(false);
  };

  useEffect(() => {
    void load();
  }, [kind]);

  const addRecent = async (id: string) => {
    const ids = await addRecentCategoryId(kind, id);
    setRecentIds(ids);
  };

  return {
    recentIds,
    isLoading,
    addRecent,
    reload: load,
  };
}
