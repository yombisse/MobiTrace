import { create } from 'zustand';

interface StatusBarState {
  backgroundColor: string | null;
  barStyle: 'light-content' | 'dark-content' | null;
  setStatusBar: (
    backgroundColor: string | null,
    barStyle: 'light-content' | 'dark-content' | null,
  ) => void;
}

export const useStatusBarStore = create<StatusBarState>((set) => ({
  backgroundColor: null,
  barStyle: null,
  setStatusBar: (backgroundColor, barStyle) => set({ backgroundColor, barStyle }),
}));
