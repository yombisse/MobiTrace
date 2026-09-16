import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createTransaction } from '../api/transactions';

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTransaction,
    onSuccess: () => {
      // Invalide la queryKey des transactions pour rafraîchir l'écran Historique
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}
