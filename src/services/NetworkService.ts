import apiClient from '../api/client';
import {
  ApiResponse,
  Reseau,
  CreateReseauRequest,
  UpdateReseauRequest,
} from '../api/types';

class NetworkService {
  /**
   * List all networks
   */
  async listNetworks(avecSupprimes: boolean = false): Promise<Reseau[]> {
    const response = await apiClient.get<Reseau[]>('/reseaux', {
      params: { avec_supprimes: avecSupprimes },
    });
    return response.data;
  }

  /**
   * Create a new network (admin only)
   */
  async createNetwork(data: CreateReseauRequest): Promise<Reseau> {
    const response = await apiClient.post<ApiResponse<Reseau>>('/reseaux', data);
    return response.data.data;
  }

  /**
   * Update an existing network
   */
  async updateNetwork(reseauId: string, data: UpdateReseauRequest): Promise<Reseau> {
    const response = await apiClient.patch<ApiResponse<Reseau>>(`/reseaux/${reseauId}`, data);
    return response.data.data;
  }

  /**
   * Delete a network (soft delete)
   */
  async deleteNetwork(reseauId: string): Promise<void> {
    await apiClient.delete(`/reseaux/${reseauId}`);
  }
}

export default new NetworkService();
