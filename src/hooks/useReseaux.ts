import { useQuery } from '@tanstack/react-query';
import { getReseaux } from '../api/reseaux';
import NetworkService from '../services/NetworkService';
import { Reseau } from '../api/types';

export function useReseaux() {
  return useQuery({
    queryKey: ['reseaux'],
    queryFn: getReseaux,
    staleTime: 30 * 1000, // 30 secondes - rafraîchissement plus fréquent
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    refetchOnWindowFocus: true, // Rafraîchir quand l'écran reprend le focus
    refetchOnReconnect: true, // Rafraîchir quand la connexion est rétablie
  });
}

export function useMesReseaux() {
  return useQuery({
    queryKey: ['mes-reseaux'],
    queryFn: async () => {
      const reseaux = await NetworkService.getMesReseaux();
      // Filtrer uniquement les réseaux actifs
      return reseaux.filter((reseau: Reseau) => reseau.actif === true);
    },
    staleTime: 30 * 1000, // 30 secondes - rafraîchissement plus fréquent
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    refetchOnWindowFocus: true, // Rafraîchir quand l'écran reprend le focus
    refetchOnReconnect: true, // Rafraîchir quand la connexion est rétablie
  });
}
