import { create } from 'zustand';
import { AuthService } from '../services';
import { User } from '../api/types';
import { queryClient } from '../api/queryClient';

export interface Agent {
  id: string;
  codeAgent: string;
  nom: string;
  telephone: string;
  photo?: string | null;
  localisationPoint?: string | null;
}

type SessionStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface SessionState {
  agent: Agent | null;
  user: User | null;
  status: SessionStatus;
  setAgent: (agent: Agent, user?: User) => void;
  updateUser: (user: User) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
  bootstrap: () => Promise<void>;
}

// Convert User to Agent
const userToAgent = (user: User): Agent => ({
  id: user.id,
  codeAgent: user.code_agent || '',
  nom: user.name,
  telephone: user.telephone,
  photo: user.photo,
  localisationPoint: user.localisation_point,
});

export const useSessionStore = create<SessionState>((set, get) => ({
  agent: null,
  user: null,
  status: 'idle',
  setAgent: (agent, user) => {
    if (get().agent?.id !== agent.id) {
      queryClient.clear();
    }
    set({ agent, user: user || null, status: 'authenticated' });
  },
  updateUser: (user) => set({ user, agent: userToAgent(user) }),
  clearSession: () => {
    queryClient.clear();
    set({ agent: null, user: null, status: 'unauthenticated' });
  },
  logout: async () => {
    try {
      await AuthService.logout();
    } finally {
      queryClient.clear();
      set({ agent: null, user: null, status: 'unauthenticated' });
    }
  },
  bootstrap: async () => {
    set({ status: 'loading' });
    try {
      // Check if user is authenticated
      const isAuth = await AuthService.isAuthenticated();
      if (isAuth) {
        // Get current user
        const user = await AuthService.getCurrentUser();
        const agent = userToAgent(user);
        if (get().agent?.id !== agent.id) {
          queryClient.clear();
        }
        set({ agent, user, status: 'authenticated' });
      } else {
        queryClient.clear();
        set({ status: 'unauthenticated' });
      }
    } catch {
      // If error, clear session and set as unauthenticated
      await AuthService.logout();
      queryClient.clear();
      set({ agent: null, user: null, status: 'unauthenticated' });
    }
  },
}));
