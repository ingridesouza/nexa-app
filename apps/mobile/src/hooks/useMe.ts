import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { User } from '../types/user';
import { fetchMe, updateMe, type UpdateMePayload } from '../services/user';

type UseMeQueryOptions = {
  enabled?: boolean;
  initialData?: User;
};

export function useMeQuery(options?: UseMeQueryOptions) {
  return useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
    enabled: options?.enabled,
    initialData: options?.initialData,
  });
}

export function useUpdateMeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateMePayload) => updateMe(payload),
    onSuccess: async (user) => {
      // Seeding the cache first avoids the full-screen loader when 'me' had
      // no data yet (right after signup), since that refetch counts as loading.
      queryClient.setQueryData(['me'], user);
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });
}
