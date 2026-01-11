import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { fetchCategories } from '../services/finance';
import type { Category } from '../types/finance';

type CategoryKind = 'INCOME' | 'EXPENSE';

type CategoriesQueryResult = {
  data: Category[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  refetch: () => void;
};

export function useCategoriesQuery(kind: CategoryKind): CategoriesQueryResult {
  const query = useQuery({
    queryKey: ['categories', kind],
    queryFn: () => fetchCategories(kind),
  });

  const data = useMemo(() => {
    const list = query.data ?? [];
    if (list.length === 0) {
      return list;
    }
    const hasKind = list.some((item) => item.kind);
    if (!hasKind) {
      return list;
    }
    return list.filter((item) => item.kind === kind);
  }, [kind, query.data]);

  return {
    data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: () => {
      void query.refetch();
    },
  };
}
