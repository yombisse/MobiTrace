import { useInfiniteQuery } from '@tanstack/react-query';
import TransactionService from '../services/TransactionService';
import { TransactionListQuery } from '../api/types';

interface UseTransactionsListParams {
  typeOperation?: 'depot' | 'retrait';
  telephone?: string;
}

export function useTransactionsList({ typeOperation, telephone }: UseTransactionsListParams) {
  return useInfiniteQuery({
    queryKey: ['transactions', typeOperation, telephone],
    queryFn: async ({ pageParam = 1 }) => {
      const query: TransactionListQuery = {
        page: pageParam,
        per_page: 20,
      };

      if (typeOperation) {
        query.type_operation = typeOperation as 'depot' | 'retrait';
      }

      if (telephone) {
        query.telephone = telephone;
      }

      const { transactions, meta } = await TransactionService.listTransactions(query);
      return { transactions, meta };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.meta.current_page < lastPage.meta.last_page) {
        return lastPage.meta.current_page + 1;
      }
      return undefined;
    },
  });
}
