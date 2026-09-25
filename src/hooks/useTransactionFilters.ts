import { useState, useMemo } from 'react';
import dayjs from 'dayjs';

export type FilterType = 'all' | 'depot' | 'retrait';
export type FilterPeriod = 'all' | 'today' | 'last7days' | 'thisMonth' | 'custom';
export type FilterStatus = 'all' | 'ENREGISTREE' | 'MODIFIEE' | 'ANNULEE';
export type FilterSort = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export interface TransactionFilters {
  type_operation: FilterType;
  periode: FilterPeriod;
  reseau_id: string;
  statut: FilterStatus;
  sort_by: FilterSort;
  date_debut?: string;
  date_fin?: string;
}

export interface FilterDraft extends TransactionFilters {
  // Même structure que TransactionFilters pour le brouillon
}

const DEFAULT_FILTERS: TransactionFilters = {
  type_operation: 'all',
  periode: 'all',
  reseau_id: '',
  statut: 'all',
  sort_by: 'date_desc',
};

export function useTransactionFilters() {
  const [appliedFilters, setAppliedFilters] = useState<TransactionFilters>(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState<FilterDraft>(DEFAULT_FILTERS);
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Compter les filtres actifs (le tri par défaut ne compte pas)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (appliedFilters.type_operation !== 'all') count++;
    if (appliedFilters.periode !== 'all') count++;
    if (appliedFilters.reseau_id) count++;
    if (appliedFilters.statut !== 'all') count++;
    return count;
  }, [appliedFilters]);

  // Ouvrir le menu et initialiser le brouillon avec les filtres appliqués
  const openFilterMenu = () => {
    setDraftFilters({ ...appliedFilters });
    setShowFilterModal(true);
  };

  // Fermer le menu
  const closeFilterMenu = () => {
    setShowFilterModal(false);
  };

  // Appliquer les filtres du brouillon
  const applyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    closeFilterMenu();
  };

  // Réinitialiser le brouillon aux valeurs par défaut
  const resetDraftFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
  };

  // Réinitialiser tous les filtres appliqués
  const resetAllFilters = () => {
    setAppliedFilters(DEFAULT_FILTERS);
  };

  // Supprimer un filtre spécifique
  const removeFilter = (filterKey: keyof TransactionFilters) => {
    setAppliedFilters((prev) => ({
      ...prev,
      [filterKey]: DEFAULT_FILTERS[filterKey],
      // Réinitialiser aussi les dates si période est réinitialisée
      ...(filterKey === 'periode' && { date_debut: undefined, date_fin: undefined }),
    }));
  };

  // Convertir les filtres en paramètres d'API
  const toApiParams = () => {
    const params: Record<string, string | number> = {};

    if (appliedFilters.type_operation !== 'all') {
      params.type_operation = appliedFilters.type_operation;
    }

    if (appliedFilters.periode === 'today') {
      params.date_debut = dayjs().format('YYYY-MM-DD');
      params.date_fin = dayjs().format('YYYY-MM-DD');
    } else if (appliedFilters.periode === 'last7days') {
      params.date_debut = dayjs().subtract(7, 'day').format('YYYY-MM-DD');
      params.date_fin = dayjs().format('YYYY-MM-DD');
    } else if (appliedFilters.periode === 'thisMonth') {
      params.date_debut = dayjs().startOf('month').format('YYYY-MM-DD');
      params.date_fin = dayjs().endOf('month').format('YYYY-MM-DD');
    } else if (appliedFilters.periode === 'custom') {
      if (appliedFilters.date_debut) params.date_debut = appliedFilters.date_debut;
      if (appliedFilters.date_fin) params.date_fin = appliedFilters.date_fin;
    }

    if (appliedFilters.reseau_id) {
      params.reseau_id = appliedFilters.reseau_id;
    }

    if (appliedFilters.statut !== 'all') {
      params.statut = appliedFilters.statut;
    }

    // Tri
    const [sortBy, sortOrder] = appliedFilters.sort_by.split('_');
    params.sort_by = sortBy;
    params.sort_order = sortOrder;

    return params;
  };

  // Obtenir le libellé d'un filtre pour l'affichage dans les puces
  const getFilterLabel = (filterKey: keyof TransactionFilters, reseaux?: any[]): string | null => {
    const value = appliedFilters[filterKey];
    if (!value || value === 'all' || value === '') return null;

    switch (filterKey) {
      case 'type_operation':
        return value === 'depot' ? 'Dépôts' : 'Retraits';
      case 'periode':
        if (value === 'today') return "Aujourd'hui";
        if (value === 'last7days') return '7 derniers jours';
        if (value === 'thisMonth') return 'Ce mois';
        if (value === 'custom') return 'Personnalisée';
        return null;
      case 'reseau_id':
        if (reseaux) {
          const reseau = reseaux.find((r: any) => r.id === value);
          return reseau?.nom || null;
        }
        return null;
      case 'statut':
        if (value === 'ENREGISTREE') return 'Enregistrée';
        if (value === 'MODIFIEE') return 'Modifiée';
        if (value === 'ANNULEE') return 'Annulée';
        return null;
      case 'sort_by':
        // Le tri ne s'affiche pas dans les puces
        return null;
      default:
        return null;
    }
  };

  return {
    appliedFilters,
    draftFilters,
    setDraftFilters,
    showFilterModal,
    openFilterMenu,
    closeFilterMenu,
    applyFilters,
    resetDraftFilters,
    resetAllFilters,
    removeFilter,
    activeFilterCount,
    toApiParams,
    getFilterLabel: (filterKey: keyof TransactionFilters, reseaux?: any[]) => {
      const value = appliedFilters[filterKey];
      if (!value || value === 'all' || value === '') return null;

      switch (filterKey) {
        case 'type_operation':
          return value === 'depot' ? 'Dépôts' : 'Retraits';
        case 'periode':
          if (value === 'today') return "Aujourd'hui";
          if (value === 'last7days') return '7 derniers jours';
          if (value === 'thisMonth') return 'Ce mois';
          if (value === 'custom') return 'Personnalisée';
          return null;
        case 'reseau_id':
          if (reseaux) {
            const reseau = reseaux.find((r: any) => r.id === value);
            return reseau?.nom || null;
          }
          return null;
        case 'statut':
          if (value === 'ENREGISTREE') return 'Enregistrée';
          if (value === 'MODIFIEE') return 'Modifiée';
          if (value === 'ANNULEE') return 'Annulée';
          return null;
        case 'sort_by':
          return null;
        default:
          return null;
      }
    },
  };
}