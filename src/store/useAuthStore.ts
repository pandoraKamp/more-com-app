import { AuthUser } from '@types';
import { AuthorizeResult } from 'react-native-app-auth';
import { create } from 'zustand';
import { StateStorage, persist, createJSONStorage, devtools } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';

const authStorage = new MMKV({
  id: 'token-storage',
  encryptionKey: 'to_be_replaced',
});

const mmkvStorage: StateStorage = {
  setItem: (name, value) => {
    return authStorage.set(name, value);
  },
  getItem: (name) => {
    const value = authStorage.getString(name);
    return value ?? null;
  },
  removeItem: (name) => {
    return authStorage.delete(name);
  },
};

export type AuthStoreState = {
  isAuthenticated: boolean;
  tokens: Pick<AuthorizeResult, 'accessToken' | 'accessTokenExpirationDate' | 'refreshToken' | 'idToken'> | undefined;
  user: AuthUser | undefined;
  setTokens: (
    tokens: Pick<AuthorizeResult, 'accessToken' | 'accessTokenExpirationDate' | 'refreshToken' | 'idToken'> | undefined,
  ) => void;
  setUser: (user: AuthUser | undefined) => void;
  clearState: () => void;
};

export const useAuthStore = create<AuthStoreState>()(
  devtools(
    persist(
      (set) => ({
        isAuthenticated: false,
        tokens: undefined,
        user: undefined,
        setTokens: (
          tokens:
            | Pick<AuthorizeResult, 'accessToken' | 'accessTokenExpirationDate' | 'refreshToken' | 'idToken'>
            | undefined,
        ) => set({ tokens }),
        setUser: (user: AuthUser | undefined) => set({ user }),
        clearState: () => set({ tokens: undefined, user: undefined }, true),
      }),
      {
        name: 'auth-storage',
        storage: createJSONStorage(() => mmkvStorage),
        partialize: (state) => ({ tokens: state.tokens }),
      },
    ),
  ),
);
