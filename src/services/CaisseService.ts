import apiClient from '../api/client';

// Types pour les soldes de caisse
export interface CaisseSolde {
  reseau: {
    id: string;
    nom: string;
    code: string;
    logo?: string;
  };
  solde_float: number;
  solde_cash: number;
}

// Types pour les sessions de caisse
export interface CaisseSession {
  reseau: {
    id: string;
    nom: string;
    code: string;
  };
  statut: 'ouverte' | 'cloturee' | 'inexistante';
  session_id: string | null;
  created_at?: string;
  solde_float_ouverture?: number;
  solde_cash_ouverture?: number;
}

// Types pour l'ouverture de session
export interface OuvrirSessionRequest {
  reseau_id: string;
  solde_float_ouverture: number;
  solde_cash_ouverture: number;
  justification?: string;
}

// Types pour la fermeture de session
export interface CloturerSessionRequest {
  session_id: string;
  solde_float_reel: number;
  solde_cash_reel: number;
  justification?: string;
}

class CaisseService {
  /**
   * Récupérer les soldes de caisse pour tous les réseaux
   * GET /api/v1/caisse/solde
   */
  async getSoldes(): Promise<CaisseSolde[]> {
    const response = await apiClient.get<{ 
      success: boolean; 
      message: string; 
      data: CaisseSolde[] 
    }>('/caisse/solde');
    return response.data.data;
  }

  /**
   * Récupérer les sessions de caisse du jour
   * GET /api/v1/caisse/sessions/aujourdhui
   */
  async getSessionsAujourdhui(): Promise<CaisseSession[]> {
    const response = await apiClient.get<{ 
      success: boolean; 
      message: string; 
      data: CaisseSession[] 
    }>('/caisse/sessions/aujourdhui');
    return response.data.data;
  }

  /**
   * Ouvrir une session de caisse
   * POST /api/v1/caisse/sessions/ouvrir
   */
  async ouvrirSession(request: OuvrirSessionRequest): Promise<any> {
    const payload: any = {
      reseau_id: request.reseau_id,
      solde_float_ouverture: request.solde_float_ouverture,
      solde_cash_ouverture: request.solde_cash_ouverture,
    };
    
    if (request.justification) {
      payload.justification = request.justification;
    }
    
    const response = await apiClient.post('/caisse/sessions/ouvrir', payload);
    return response.data;
  }

  /**
   * Clôturer une session de caisse
   * POST /api/v1/caisse/sessions/{session_id}/cloturer
   */
  async cloturerSession(request: CloturerSessionRequest): Promise<any> {
    const payload: any = {
      solde_float_reel: request.solde_float_reel,
      solde_cash_reel: request.solde_cash_reel,
    };
    
    if (request.justification) {
      payload.justification = request.justification;
    }
    
    console.log('📤 Cloturer session payload:', payload);
    
    const response = await apiClient.post(`/caisse/sessions/${request.session_id}/cloturer`, payload);
    return response.data;
  }

  /**
   * Vérifier si une session est ouverte pour un réseau
   */
  async verifierSessionOuverte(reseauId: string): Promise<boolean> {
    try {
      const sessions = await this.getSessionsAujourdhui();
      const sessionReseau = sessions.find(s => s.reseau.id === reseauId);
      return sessionReseau?.statut === 'ouverte';
    } catch (error) {
      console.error('Erreur vérification session caisse:', error);
      return false;
    }
  }

  /**
   * Récupérer la session d'un réseau spécifique
   */
  async getSessionDuReseau(reseauId: string): Promise<CaisseSession | null> {
    try {
      const sessions = await this.getSessionsAujourdhui();
      return sessions.find(s => s.reseau.id === reseauId) || null;
    } catch (error) {
      console.error('Erreur récupération session caisse:', error);
      return null;
    }
  }
}

export default new CaisseService();
