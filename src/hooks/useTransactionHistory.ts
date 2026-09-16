import { useQuery } from '@tanstack/react-query';
import TransactionService from '../services/TransactionService';

export function useTransactionHistory(transactionId: string) {
  return useQuery({
    queryKey: ['transactionHistory', transactionId],
    queryFn: () => TransactionService.getTransactionHistory(transactionId),
    enabled: !!transactionId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
