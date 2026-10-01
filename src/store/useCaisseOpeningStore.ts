import { create } from 'zustand';

interface CaisseOpeningBalances {
  [reseauId: string]: {
    solde_float: number;
    solde_cash: number;
    timestamp: number;
  };
}

interface CaisseOpeningStore {
  openingBalances: CaisseOpeningBalances;
  setOpeningBalance: (reseauId: string, soldeFloat: number, soldeCash: number) => void;
  clearOpeningBalance: (reseauId: string) => void;
  clearAllOpeningBalances: () => void;
}

export const useCaisseOpeningStore = create<CaisseOpeningStore>((set) => ({
  openingBalances: {},
  setOpeningBalance: (reseauId, soldeFloat, soldeCash) =>
    set((state) => ({
      openingBalances: {
        ...state.openingBalances,
        [reseauId]: {
          solde_float: soldeFloat,
          solde_cash: soldeCash,
          timestamp: Date.now(),
        },
      },
    })),
  clearOpeningBalance: (reseauId) =>
    set((state) => {
      const newBalances = { ...state.openingBalances };
      delete newBalances[reseauId];
      return { openingBalances: newBalances };
    }),
  clearAllOpeningBalances: () => set({ openingBalances: {} }),
}));
