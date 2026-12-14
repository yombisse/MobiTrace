import apiClient from '../api/client';
import {
  ApiResponse,
  Client,
  ClientLookupResponse,
  UpdateClientRequest,
  Transaction,
  PaginationMeta,
} from '../api/types';

class ClientService {
  /**
   * List all clients with pagination
   */
  async listClients(page: number = 1, perPage: number = 20): Promise<{ clients: Client[]; meta: PaginationMeta }> {
    const response = await apiClient.get<ApiResponse<Client[]>>('/clients', {
      params: { page, per_page: perPage },
    });

    return {
      clients: response.data.data,
      meta: response.data.meta as PaginationMeta,
    };
  }

  /**
   * Lookup a client by phone number
   */
  async lookupClient(telephone: string): Promise<ClientLookupResponse> {
    console.log('🔍 Lookup client with telephone:', telephone);
    const response = await apiClient.get<ApiResponse<ClientLookupResponse>>('/clients/lookup', {
      params: { telephone },
    });
    console.log('✅ Lookup response:', response.data);
    return response.data.data;
  }

  /**
   * Get client details by ID
   */
  async getClientDetails(clientId: string): Promise<Client> {
    const response = await apiClient.get<ApiResponse<Client>>(`/clients/${clientId}`);
    return response.data.data;
  }

  /**
   * Get client transactions
   */
  async getClientTransactions(clientId: string, perPage: number = 20, page: number = 1): Promise<{ transactions: Transaction[]; meta: PaginationMeta }> {
    const response = await apiClient.get<ApiResponse<Transaction[]>>(`/clients/${clientId}/transactions`, {
      params: { per_page: perPage, page },
    });

    return {
      transactions: response.data.data,
      meta: response.data.meta as PaginationMeta,
    };
  }

  /**
   * Update client information
   */
  async updateClient(clientId: string, data: UpdateClientRequest): Promise<Client> {
    const response = await apiClient.patch<ApiResponse<Client>>(`/clients/${clientId}`, data);
    return response.data.data;
  }
}

export default new ClientService();
