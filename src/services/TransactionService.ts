import apiClient from '../api/client';
import {
  ApiResponse,
  Transaction,
  CreateTransactionRequest,
  CreateTransactionResponse,
  TransactionListQuery,
  UpdateTransactionRequest,
  CancelTransactionRequest,
  TransactionHistory,
  PaginationMeta,
} from '../api/types';

class TransactionService {
  /**
   * Create a new transaction (deposit or withdrawal)
   */
  async createTransaction(data: CreateTransactionRequest): Promise<CreateTransactionResponse> {
    const response = await apiClient.post<ApiResponse<CreateTransactionResponse>>('/transactions', data);
    return response.data.data;
  }

  /**
   * List transactions with filters and pagination
   */
  async listTransactions(query: TransactionListQuery = {}): Promise<{ transactions: Transaction[]; meta: PaginationMeta }> {
    const response = await apiClient.get<ApiResponse<Transaction[]>>('/transactions', {
      params: query,
    });

    return {
      transactions: response.data.data,
      meta: response.data.meta as PaginationMeta,
    };
  }

  /**
   * Get transaction details by ID
   */
  async getTransactionDetails(transactionId: string): Promise<Transaction> {
    const response = await apiClient.get<Transaction>(`/transactions/${transactionId}`);
    return response.data;
  }

  /**
   * Update an existing transaction
   */
  async updateTransaction(transactionId: string, data: UpdateTransactionRequest): Promise<Transaction> {
    const response = await apiClient.patch<Transaction>(`/transactions/${transactionId}`, data);
    return response.data;
  }

  /**
   * Cancel a transaction
   */
  async cancelTransaction(transactionId: string, data: CancelTransactionRequest): Promise<Transaction> {
    const response = await apiClient.post<Transaction>(`/transactions/${transactionId}/cancel`, data);
    return response.data;
  }

  /**
   * Get transaction history
   */
  async getTransactionHistory(transactionId: string): Promise<TransactionHistory[]> {
    const response = await apiClient.get<{ data: TransactionHistory[] }>(`/transactions/${transactionId}/history`);
    return response.data.data;
  }
}

export default new TransactionService();
