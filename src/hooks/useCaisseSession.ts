import { useQuery } from '@tanstack/react-query';
import CaisseService, { CaisseSession, OuvrirSessionRequest, CloturerSessionRequest } from '../services/CaisseService';

export const verifierSessionOuverte = async (reseauId: string): Promise<boolean> => {
  return CaisseService.verifierSessionOuverte(reseauId);
};

export const getSessionDuReseau = async (reseauId: string): Promise<CaisseSession | null> => {
  return CaisseService.getSessionDuReseau(reseauId);
};

export const ouvrirSession = async (reseauId: string, soldeFloat: number, soldeCash: number) => {
  const request: OuvrirSessionRequest = {
    reseau_id: reseauId,
    solde_float_ouverture: soldeFloat,
    solde_cash_ouverture: soldeCash,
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
  return {
    verifierSessionOuverte,
    getSessionDuReseau,
    ouvrirSession,
    cloturerSession,
  };
}
