import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import CaisseService, { CaisseSolde, CaisseSession } from '../services/CaisseService';
import { useMesReseaux } from './useReseaux';
import { useCaisseOpeningStore } from '../store/useCaisseOpeningStore';

interface CombinedCaisseData {
  reseau: {
    id: string;
    nom: string;
    code: string;
  };
  solde_float: number;
  solde_cash: number;
  session: CaisseSession | null;
}

export function useCaisseDashboard() {
  const queryClient = useQueryClient();
  const { data: reseaux } = useMesReseaux();
  const openingBalances = useCaisseOpeningStore((state) => state.openingBalances);

  const { data: soldes } = useQuery({
    queryKey: ['caisse', 'solde'],
    queryFn: () => CaisseService.getSoldes(),
  });

  const { data: sessions } = useQuery({
    queryKey: ['caisse', 'sessions', 'aujourdhui'],
    queryFn: () => CaisseService.getSessionsAujourdhui(),
  });

  const combinedData = React.useMemo(() => {
    if (!reseaux || !soldes || !sessions) return [];

    return reseaux.map((reseau) => {
      const solde = soldes.find((s) => s.reseau.id === reseau.id);
      const session = sessions.find((s) => s.reseau.id === reseau.id) || null;

      // Si une session est ouverte et que les soldes sont à 0, utiliser les soldes d'ouverture stockés
      // L'API /caisse/solde ne met pas à jour les soldes immédiatement après l'ouverture
      const soldeFloatNum = typeof solde?.solde_float === 'string' 
        ? parseFloat(solde.solde_float) 
        : solde?.solde_float || 0;
      const soldeCashNum = typeof solde?.solde_cash === 'string' 
        ? parseFloat(solde.solde_cash) 
        : solde?.solde_cash || 0;

      const storedOpeningBalance = openingBalances[reseau.id];
      const useOpeningBalances = session?.statut === 'ouverte' && 
        (soldeFloatNum === 0 || soldeCashNum === 0) &&
        storedOpeningBalance;

      return {
        reseau,
        solde_float: useOpeningBalances ? storedOpeningBalance.solde_float : soldeFloatNum,
        solde_cash: useOpeningBalances ? storedOpeningBalance.solde_cash : soldeCashNum,
        session,
      };
    });
  }, [reseaux, soldes, sessions, openingBalances]);

  const sessionsEnAttente = React.useMemo(() => {
    if (!sessions) return [];
    const today = new Date().toISOString().split('T')[0];
    
    return sessions.filter((session) => {
      const sessionDate = session.created_at?.split('T')[0];
      return (
        (session.statut === 'cloturee' || session.statut === 'ouverte') &&
        sessionDate &&
        sessionDate < today
      );
    });
  }, [sessions]);

  return {
    data: combinedData,
    soldes,
    sessions,
    sessionsEnAttente,
    isLoading: !soldes || !sessions,
    refetch: () => {
      queryClient.invalidateQueries({ queryKey: ['caisse', 'solde'] });
      queryClient.invalidateQueries({ queryKey: ['caisse', 'sessions', 'aujourdhui'] });
    },
  };
}
