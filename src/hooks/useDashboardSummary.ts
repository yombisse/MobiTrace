import { useQuery } from '@tanstack/react-query';
import DashboardService from '../services/DashboardService';

export function useDashboardSummary() {
  console.log('🏠 useDashboardSummary called');
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => DashboardService.getDashboardSummary(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
