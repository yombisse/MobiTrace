import { useInfiniteQuery } from '@tanstack/react-query';
import TransactionService from '../services/TransactionService';
import { TransactionListQuery } from '../api/types';

interface UseTransactionsListParams {
  type_operation?: 'depot' | 'retrait';
  date_debut?: string;
  date_fin?: string;
  reseau_id?: string;
  statut?: string;
  sort_by?: string;
  sort_order?: string;
}

export function useTransactionsList(params: UseTransactionsListParams = {}) {
  const query = useInfiniteQuery({
    queryKey: ['transactions', params],
    queryFn: async ({ pageParam = 1 }) => {
      const query: TransactionListQuery = {
        page: pageParam,
        per_page: 20,
      };

      if (params.type_operation) {
        query.type_operation = params.type_operation;
      }

      if (params.date_debut) {
        query.date_debut = params.date_debut;
      }

      if (params.date_fin) {
        query.date_fin = params.date_fin;
      }

      if (params.reseau_id) {
        query.reseau_id = params.reseau_id;
      }

      if (params.statut) {
        query.statut = params.statut as 'ENREGISTREE' | 'MODIFIEE' | 'ANNULEE';
      }

      if (params.sort_by) {
        query.sort_by = params.sort_by;
      }

      if (params.sort_order) {
        query.sort_order = params.sort_order;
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

  // Extraire le summary de la première page pour les totaux globaux
  const summary = query.data?.pages[0]?.meta?.summary;

  return {
    ...query,
    refetch: query.refetch,
    summary,
  };
}
