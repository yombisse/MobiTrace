import { useQuery } from '@tanstack/react-query';
import { getReseaux } from '../api/reseaux';

export function useReseaux() {
  return useQuery({
    queryKey: ['reseaux'],
    queryFn: getReseaux,
    staleTime: 5 * 60 * 1000, // 5 minutes - les réseaux changent rarement
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}
