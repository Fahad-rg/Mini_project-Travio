import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';

import { AuthUser } from '@/lib/auth';

const safeStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(name, value);
    } catch {
      /* ignore */
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

export interface AuthState {
  user: AuthUser | null;
  isGuest: boolean;
  setUser: (user: AuthUser | null) => void;
  continueAsGuest: () => void;
  updateDisplayName: (fullName: string) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isGuest: false,
      setUser: (user) => set({ user, isGuest: false }),
      continueAsGuest: () =>
        set({
          user: {
            id: 'guest-local',
            email: 'guest@travio.app',
            fullName: 'Guest Traveler',
            provider: 'guest',
          },
          isGuest: true,
        }),
      updateDisplayName: (fullName) =>
        set((state) => {
          const cleanName = fullName.trim();
          if (!cleanName) return state;
          if (!state.user) {
            return {
              user: {
                id: 'guest-local',
                email: 'guest@travio.app',
                fullName: cleanName,
                provider: 'guest',
              },
              isGuest: true,
            };
          }
          return {
            user: {
              ...state.user,
              fullName: cleanName,
            },
          };
        }),
      signOut: () => set({ user: null, isGuest: false }),
    }),
    {
      name: '@travio/auth_store',
      storage: createJSONStorage(() => safeStorage),
    }
  )
);
