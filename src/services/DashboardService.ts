import apiClient from '../api/client';
import { DashboardSummary } from '../api/types';

class DashboardService {
  /**
   * Get dashboard summary
   */
  async getDashboardSummary(): Promise<DashboardSummary> {
    const response = await apiClient.get<{ data: DashboardSummary; success: boolean; message: string }>('/dashboard');
    console.log('🚀 Dashboard Response:', response.data);
    return response.data.data;
  }
}

export default new DashboardService();
