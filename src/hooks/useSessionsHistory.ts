import { useInfiniteQuery } from '@tanstack/react-query';
import CaisseSessionsService, { HistoriqueParams } from '../services/CaisseSessionsService';

interface UseSessionsHistoryParams extends HistoriqueParams {
  limit?: number;
}

export function useSessionsHistory(params: UseSessionsHistoryParams = {}) {
  const query = useInfiniteQuery({
    queryKey: ['sessions-historique', params],
    queryFn: async ({ pageParam = 0 }) => {
      const pageSize = params.limit || 20;
      const queryParams: HistoriqueParams = {
        ...params,
        limit: pageSize,
        offset: pageParam,
      };

      const sessions = await CaisseSessionsService.getHistorique(queryParams);

      return {
        sessions,
        hasMore: sessions.length === pageSize,
      };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => lastPage.hasMore
      ? allPages.length * (params.limit || 20)
      : undefined,
  });

  return {
    ...query,
    refetch: query.refetch,
  };
}
