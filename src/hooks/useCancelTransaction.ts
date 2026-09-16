import { useMutation, useQueryClient } from '@tanstack/react-query';
import TransactionService from '../services/TransactionService';

export function useCancelTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ transactionId, data }: { transactionId: string; data: any }) => 
      TransactionService.cancelTransaction(transactionId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactionHistory'] });
      queryClient.invalidateQueries({ queryKey: ['transaction'] });
    },
  });
}
