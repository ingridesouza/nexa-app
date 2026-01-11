import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteTransaction } from '../services/finance';

export function useDeleteTransactionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTransaction,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}
