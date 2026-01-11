import { useQuery } from '@tanstack/react-query';

import { fetchTransactions } from '../services/finance';
import type { Transaction } from '../types/finance';

export type TransactionsFilter = 'ALL' | 'INCOME' | 'EXPENSE';

type TransactionsQueryResult = {
  data: Transaction[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  refetch: () => void;
};

export function useTransactionsQuery(
  month: string,
  filter: TransactionsFilter,
): TransactionsQueryResult {
  const kind = filter === 'ALL' ? undefined : filter;
  const query = useQuery({
    queryKey: ['transactions', month, filter],
    queryFn: () => fetchTransactions({ month, kind }),
  });

  return {
    data: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: () => {
      void query.refetch();
    },
  };
}
