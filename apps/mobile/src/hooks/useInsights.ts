import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchInsights } from '../services/insights';

/** Without a month, the server picks the latest one that has movements. */
export function useInsights(month?: string) {
  return useQuery({
    queryKey: ['insights', month ?? 'latest'],
    queryFn: () => fetchInsights(month),
    placeholderData: keepPreviousData,
  });
}
