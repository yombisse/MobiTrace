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
    const response = await apiClient.get<ApiResponse<Reseau[]>>('/reseaux', {
      params: { avec_supprimes: avecSupprimes },
    });
    return response.data.data;
  }

  /**
   * Get user's networks with active status
   */
  async getMesReseaux(): Promise<Reseau[]> {
    const response = await apiClient.get<ApiResponse<Reseau[]>>('/mes-reseaux');
    return response.data.data;
  }

  /**
   * Update network active status
   */
  async updateReseauActif(reseauId: string, actif: boolean): Promise<Reseau> {
    const response = await apiClient.patch<ApiResponse<Reseau>>(`/mes-reseaux/${reseauId}`, { actif });
    return response.data.data;
  }

  /**
   * Create a network for the authenticated agent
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
