import { create } from 'zustand';
import { AuthService } from '../services';
import { User } from '../api/types';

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

export const useSessionStore = create<SessionState>((set) => ({
  agent: null,
  user: null,
  status: 'idle',
  setAgent: (agent, user) => set({ agent, user: user || null, status: 'authenticated' }),
  clearSession: () => set({ agent: null, user: null, status: 'unauthenticated' }),
  logout: async () => {
    await AuthService.logout();
    set({ agent: null, user: null, status: 'unauthenticated' });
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
        set({ agent, user, status: 'authenticated' });
      } else {
        set({ status: 'unauthenticated' });
      }
    } catch (error) {
      // If error, clear session and set as unauthenticated
      await AuthService.logout();
      set({ agent: null, user: null, status: 'unauthenticated' });
    }
  },
}));
