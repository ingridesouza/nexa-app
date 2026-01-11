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
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });
}
