import apiClient from './client';
import { Transaction, Client } from './types';

export interface CreateTransactionPayload {
  telephone: string;
  nom?: string;
  prenoms?: string;
  reseau_id: string;
  type_operation: 'depot' | 'retrait';
  montant: number;
  solde_apres_operation?: number;
  note?: string;
}

export interface ClientSummary {
  id: string;
  telephone: string;
  nom: string | null;
  prenoms: string | null;
}

export interface CreateTransactionResponse {
  transaction: Transaction;
  client: ClientSummary;
  client_existant: boolean;
}

export async function createTransaction(payload: CreateTransactionPayload): Promise<CreateTransactionResponse> {
  const response = await apiClient.post<CreateTransactionResponse>('/transactions', payload);
  return response.data.data;
}
