import { useInfiniteQuery } from '@tanstack/react-query';
import CaisseSessionsService, { HistoriqueParams } from '../services/CaisseSessionsService';

interface UseSessionsHistoryParams extends HistoriqueParams {
  limit?: number;
}

export function useSessionsHistory(params: UseSessionsHistoryParams = {}) {
  const query = useInfiniteQuery({
    queryKey: ['sessions-historique', params],
    queryFn: async ({ pageParam = 0 }) => {
      const queryParams: HistoriqueParams = {
        ...params,
        limit: params.limit || 20,
      };

      // Pour la pagination, on peut utiliser un offset ou simplement charger par dates
      // Pour l'instant, on charge tout avec un offset simulé
      const sessions = await CaisseSessionsService.getHistorique(queryParams);
      
      // Simuler la pagination en retournant des "pages"
      // Note: l'API semble ne pas avoir de pagination native, donc on divise les résultats
      const pageSize = params.limit || 20;
      const startIndex = pageParam * pageSize;
      const endIndex = startIndex + pageSize;
      const pageData = sessions.slice(startIndex, endIndex);
      
      return {
        sessions: pageData,
        allSessions: sessions,
        hasMore: endIndex < sessions.length,
      };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      if (lastPage.hasMore) {
        return lastPage.sessions.length > 0 ? (lastPage.sessions.length / (params.limit || 20)) : undefined;
      }
      return undefined;
    },
  });

  return {
    ...query,
    refetch: query.refetch,
  };
}
