import { create } from 'zustand';

export interface Agent {
  id: number;
  codeAgent: string;
  nom: string;
  telephone: string;
  photo?: string;
  localisationPoint?: string;
}

type SessionStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface SessionState {
  agent: Agent | null;
  status: SessionStatus;
  setAgent: (agent: Agent) => void;
  clearSession: () => void;
  bootstrap: () => Promise<void>;
}

export const useSessionStore = create<SessionState>((set) => ({
  agent: null,
  status: 'idle',
  setAgent: (agent) => set({ agent, status: 'authenticated' }),
  clearSession: () => set({ agent: null, status: 'unauthenticated' }),
  bootstrap: async () => {
    set({ status: 'loading' });
    // TODO: brancher keychain + GET /api/user ici quand l'API sera prête
    await new Promise((resolve) => setTimeout(() => resolve(undefined), 1200));
    set({ status: 'unauthenticated' });
  },
}));
