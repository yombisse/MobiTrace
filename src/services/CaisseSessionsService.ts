import apiClient from '../api/client';
import * as Keychain from 'react-native-keychain';
import RNFS from 'react-native-blob-util';

// Types pour l'historique des sessions
export interface SessionHistorique {
  id: string;
  date: string;
  reseau: {
    id: string;
    nom: string;
    code: string;
  };
  solde_float_ouverture: number;
  solde_cash_ouverture: number;
  solde_float_theorique: number;
  solde_cash_theorique: number;
  solde_float_reel: number;
  solde_cash_reel: number;
  ecart_float: number;
  ecart_cash: number;
  statut: 'ouverte' | 'cloturee';
  ouverte_at: string;
  cloturee_at: string;
}

export interface HistoriqueParams {
  reseau_id?: string;
  date_start?: string;
  date_end?: string;
  limit?: number;
  offset?: number;
}

// Types pour le bilan de session
export interface SessionBilan {
  id: string;
  date: string;
  reseau: {
    id: string;
    nom: string;
    code: string;
  };
  solde_float_ouverture: number;
  solde_cash_ouverture: number;
  solde_float_theorique: number | null;
  solde_cash_theorique: number | null;
  solde_float_reel: number | null;
  solde_cash_reel: number | null;
  ecart_float: number | null;
  ecart_cash: number | null;
  ecart_float_ouverture: number | null;
  ecart_cash_ouverture: number | null;
  justification: string | null;
  justification_ouverture: string | null;
  statut: 'ouverte' | 'cloturee';
  ouverte_at: string;
  cloturee_at: string | null;
}

export interface TransactionResume {
  id: string;
  type_operation: 'depot' | 'retrait';
  montant: number;
  reference: string;
  client: {
    id: string;
    nom: string | null;
    prenoms: string | null;
    telephone: string;
  };
  created_at: string;
}

export interface AjustementResume {
  id: string;
  type: 'recharge' | 'correction';
  montant_float: number;
  montant_cash: number;
  motif: string;
  created_at: string;
}

export interface SessionResume {
  nombre_transactions: number;
  total_depots: number;
  total_retraits: number;
  nombre_ajustements: number;
  total_ajustements_float: number;
  total_ajustements_cash: number;
}

export interface SessionBilanData {
  session: SessionBilan;
  transactions: TransactionResume[];
  ajustements: AjustementResume[];
  resume: SessionResume;
}

export interface ExportPdfError {
  status: number;
  message: string;
}

class CaisseSessionsService {
  /**
   * Récupérer l'historique des sessions clôturées
   * GET /api/v1/caisse/sessions/historique
   */
  async getHistorique(params: HistoriqueParams = {}): Promise<SessionHistorique[]> {
    const queryParams = new URLSearchParams();
    if (params.reseau_id) queryParams.append('reseau_id', params.reseau_id);
    if (params.date_start) queryParams.append('date_start', params.date_start);
    if (params.date_end) queryParams.append('date_end', params.date_end);
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.offset !== undefined) queryParams.append('offset', params.offset.toString());

    const url = `/caisse/sessions/historique${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    
    const response = await apiClient.get<{
      success: boolean;
      message: string;
      data: SessionHistorique[];
    }>(url);
    
    return response.data.data;
  }

  /**
   * Récupérer le bilan détaillé d'une session
   * GET /api/v1/caisse/sessions/{session}/bilan
   */
  async getBilan(sessionId: string): Promise<SessionBilanData> {
    const response = await apiClient.get<{
      success: boolean;
      message: string;
      data: SessionBilanData;
    }>(`/caisse/sessions/${sessionId}/bilan`);

    return response.data.data;
  }

  /**
   * Exporter le PDF d'une session
   * GET /api/v1/caisse/sessions/{session}/export-pdf
   */
  async exportSessionPdf(sessionId: string): Promise<string> {
    const credentials = await Keychain.getGenericPassword();
    const token = credentials === false ? null : credentials.password;

    if (!token) {
      const error: ExportPdfError = { status: 401, message: 'Non authentifié' };
      throw error;
    }

    const url = `${apiClient.defaults.baseURL}/caisse/sessions/${sessionId}/export-pdf`;

    const result = await RNFS.config({
      fileCache: true,
      appendExt: 'pdf',
    })
      .fetch('GET', url, {
        Authorization: `Bearer ${token}`,
        Accept: 'application/pdf',
      });

    const status = result.info().status;

    if (status !== 200) {
      let errorMessage = 'Erreur inconnue';
      try {
        const errorBody = await result.json();
        errorMessage = errorBody?.message || 'Erreur inconnue';
      } catch (parseError) {
        if (status === 404) {
          errorMessage = 'Service d\'export indisponible';
        } else if (status === 500) {
          errorMessage = 'Erreur serveur';
        } else {
          errorMessage = `Erreur HTTP ${status}`;
        }
      }
      result.flush();

      const error: ExportPdfError = {
        status,
        message: errorMessage,
      };
      throw error;
    }

    return result.path();
  }

  /**
   * Exporter le PDF de plusieurs sessions (batch)
   * POST /api/v1/caisse/sessions/export-pdf-batch
   */
  async exportSessionsPdfBatch(sessionIds: string[]): Promise<string> {
    if (sessionIds.length > 10) {
      throw new Error('Maximum 10 sessions par export.');
    }

    const credentials = await Keychain.getGenericPassword();
    const token = credentials === false ? null : credentials.password;

    if (!token) {
      const error: ExportPdfError = { status: 401, message: 'Non authentifié' };
      throw error;
    }

    const url = `${apiClient.defaults.baseURL}/caisse/sessions/export-pdf-batch`;

    const result = await RNFS.config({
      fileCache: true,
      appendExt: 'pdf',
    })
      .fetch('POST', url, {
        Authorization: `Bearer ${token}`,
        Accept: 'application/pdf',
        'Content-Type': 'application/json',
      }, JSON.stringify({ session_ids: sessionIds }));

    const status = result.info().status;

    if (status !== 200) {
      let errorMessage = 'Erreur inconnue';
      try {
        const errorBody = await result.json();
        errorMessage = errorBody?.message || 'Erreur inconnue';
      } catch (parseError) {
        if (status === 404) {
          errorMessage = 'Service d\'export indisponible';
        } else if (status === 500) {
          errorMessage = 'Erreur serveur';
        } else {
          errorMessage = `Erreur HTTP ${status}`;
        }
      }
      result.flush();

      const error: ExportPdfError = {
        status,
        message: errorMessage,
      };
      throw error;
    }

    return result.path();
  }
}

export default new CaisseSessionsService();
