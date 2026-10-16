import { useQuery } from '@tanstack/react-query';
import { getReseaux } from '../api/reseaux';
import NetworkService from '../services/NetworkService';
import { Reseau } from '../api/types';
import { useSessionStore } from '../store/useSessionStore';

export function useReseaux() {
  const agentId = useSessionStore((state) => state.agent?.id);
  return useQuery({
    queryKey: ['reseaux', agentId],
    queryFn: getReseaux,
    enabled: !!agentId,
    staleTime: 30 * 1000, // 30 secondes - rafraîchissement plus fréquent
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    refetchOnWindowFocus: true, // Rafraîchir quand l'écran reprend le focus
    refetchOnReconnect: true, // Rafraîchir quand la connexion est rétablie
  });
}

export function useMesReseaux() {
  const agentId = useSessionStore((state) => state.agent?.id);
  return useQuery({
    queryKey: ['mes-reseaux', agentId],
    queryFn: async () => {
      const reseaux = await NetworkService.getMesReseaux();
      return reseaux.filter((reseau: Reseau) => reseau.actif === true);
    },
    enabled: !!agentId,
    staleTime: 30 * 1000, // 30 secondes - rafraîchissement plus fréquent
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    refetchOnWindowFocus: true, // Rafraîchir quand l'écran reprend le focus
    refetchOnReconnect: true, // Rafraîchir quand la connexion est rétablie
  });
}
