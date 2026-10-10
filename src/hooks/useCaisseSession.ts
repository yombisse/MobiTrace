import { useQuery, useQueryClient } from '@tanstack/react-query';
import CaisseService, { CaisseSession, OuvrirSessionRequest, CloturerSessionRequest } from '../services/CaisseService';

export const verifierSessionOuverte = async (reseauId: string): Promise<boolean> => {
  return CaisseService.verifierSessionOuverte(reseauId);
};

export const getSessionDuReseau = async (reseauId: string): Promise<CaisseSession | null> => {
  return CaisseService.getSessionDuReseau(reseauId);
};

export const ouvrirSession = async (reseauId: string, soldeFloat: number, soldeCash: number, justification?: string) => {
  const request: OuvrirSessionRequest = {
    reseau_id: reseauId,
    solde_float_ouverture: soldeFloat,
    solde_cash_ouverture: soldeCash,
    justification,
  };
  return CaisseService.ouvrirSession(request);
};

export const cloturerSession = async (sessionId: string, soldeFloat: number, soldeCash: number, justification?: string) => {
  const request: CloturerSessionRequest = {
    session_id: sessionId,
    solde_float_reel: soldeFloat,
    solde_cash_reel: soldeCash,
    justification,
  };
  return CaisseService.cloturerSession(request);
};

export function useCaisseSession() {
  const queryClient = useQueryClient();

  const ouvrirSessionWithInvalidation = async (reseauId: string, soldeFloat: number, soldeCash: number, justification?: string) => {
    const result = await ouvrirSession(reseauId, soldeFloat, soldeCash, justification);
    // Invalider les queries après ouverture
    queryClient.invalidateQueries({ queryKey: ['caisse', 'solde'] });
    queryClient.invalidateQueries({ queryKey: ['caisse', 'sessions', 'aujourdhui'] });
    queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] });
    return result;
  };

  const cloturerSessionWithInvalidation = async (sessionId: string, soldeFloat: number, soldeCash: number, justification?: string) => {
    const result = await cloturerSession(sessionId, soldeFloat, soldeCash, justification);
    // Invalider les queries après clôture
    queryClient.invalidateQueries({ queryKey: ['caisse', 'solde'] });
    queryClient.invalidateQueries({ queryKey: ['caisse', 'sessions', 'aujourdhui'] });
    queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] });
    queryClient.invalidateQueries({ queryKey: ['session-bilan', sessionId] });
    return result;
  };

  return {
    verifierSessionOuverte,
    getSessionDuReseau,
    ouvrirSession: ouvrirSessionWithInvalidation,
    cloturerSession: cloturerSessionWithInvalidation,
  };
}
