import apiClient from '../api/client';
import { HealthCheckResponse } from '../api/types';

class HealthService {
  /**
   * Public health check
   */
  async publicHealthCheck(): Promise<HealthCheckResponse> {
    const response = await apiClient.get<HealthCheckResponse>('/health');
    return response.data;
  }

  /**
   * Authenticated health check
   */
  async authenticatedHealthCheck(): Promise<HealthCheckResponse> {
    const response = await apiClient.get<HealthCheckResponse>('/health/authenticated');
    return response.data;
  }
}

export default new HealthService();
