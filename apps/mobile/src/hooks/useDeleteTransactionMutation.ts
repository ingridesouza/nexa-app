import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteTransaction } from '../services/finance';
import { STALE_AFTER_IMPORT } from '../utils/staleAfterImport';

export function useDeleteTransactionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTransaction,
    onSuccess: async () => {
      await Promise.all(
        STALE_AFTER_IMPORT.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
}
