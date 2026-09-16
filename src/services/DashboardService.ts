import apiClient from '../api/client';
import { DashboardSummary } from '../api/types';

class DashboardService {
  /**
   * Get dashboard summary
   */
  async getDashboardSummary(): Promise<DashboardSummary> {
    const response = await apiClient.get<DashboardSummary>('/dashboard');
    return response.data;
  }
}

export default new DashboardService();
