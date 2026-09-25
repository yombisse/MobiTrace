import apiClient from './client';
import { Transaction, Client } from './types';
import * as Keychain from 'react-native-keychain';
import RNFS from 'react-native-blob-util';

export interface CreateTransactionPayload {
  telephone: string;
  nom?: string;
  prenoms?: string;
  date_naissance?: string;
  nationalite?: string;
  type_piece?: string;
  numero_piece?: string;
  date_delivrance_piece?: string;
  date_expiration_piece?: string;
  cni_recto?: string;
  cni_verso?: string;
  reseau_id: string;
  type_operation: 'depot' | 'retrait';
  montant: number;
  solde_apres_operation?: number;
  note?: string;
  client_confirme?: boolean;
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

export interface ExportPdfParams {
  debut: string;
  fin: string;
  reseau?: string;
}

export interface ExportPdfError {
  status: number;
  message: string;
}

export async function createTransaction(payload: CreateTransactionPayload): Promise<CreateTransactionResponse> {
  console.log('Creating transaction with payload:', payload);
  const response = await apiClient.post<CreateTransactionResponse>('/transactions', payload);
  return response.data;
}

export async function exportTransactionsPdf(params: ExportPdfParams): Promise<string> {
  // Récupérer le token via la même source que l'intercepteur d'apiClient
  const credentials = await Keychain.getGenericPassword();
  const token = credentials === false ? null : credentials.password;

  if (!token) {
    const error: ExportPdfError = { status: 401, message: 'Non authentifié' };
    throw error;
  }

  // Construire l'URL à partir de apiClient.defaults.baseURL
  const queryParams = new URLSearchParams({
    debut: params.debut,
    fin: params.fin,
    ...(params.reseau && { reseau: params.reseau }),
  });
  const url = `${apiClient.defaults.baseURL}/transactions/export?${queryParams.toString()}`;

  // Télécharger avec react-native-blob-util
  const result = await RNFS.config({
    fileCache: true,
    appendExt: 'pdf',
  })
    .fetch('GET', url, {
      Authorization: `Bearer ${token}`,
      Accept: 'application/pdf',
    });

  // Lire le statut
  const status = result.info().status;

  if (status !== 200) {
    // Lire le corps pour le message d'erreur
    let errorMessage = 'Erreur inconnue';
    try {
      const errorBody = await result.json();
      errorMessage = errorBody?.message || 'Erreur inconnue';
    } catch (parseError) {
      // Si le corps n'est pas du JSON (ex: page HTML d'erreur), utiliser un message générique
      if (status === 404) {
        errorMessage = 'Service d\'export indisponible';
      } else if (status === 500) {
        errorMessage = 'Erreur serveur';
      } else {
        errorMessage = `Erreur HTTP ${status}`;
      }
    }
    // Supprimer le fichier temporaire
    result.flush();

    const error: ExportPdfError = {
      status,
      message: errorMessage,
    };
    throw error;
  }

  // Retourner le chemin du fichier
  return result.path();
}
