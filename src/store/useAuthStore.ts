import { AuthUser } from '@types';
import { AuthorizeResult } from 'react-native-app-auth';
import { create } from 'zustand';
import { StateStorage, persist, createJSONStorage } from 'zustand/middleware';
import zustandFlipper from 'react-native-flipper-zustand';
import { MMKV } from 'react-native-mmkv';
import { initializeMMKVFlipper } from 'react-native-mmkv-flipper-plugin';

const authStorage = new MMKV({
  id: 'token-storage',
  encryptionKey: 'to_be_replaced',
});

if (__DEV__) {
  initializeMMKVFlipper({ default: authStorage });
}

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

export type AuthTokens = Pick<
  AuthorizeResult,
  'accessToken' | 'accessTokenExpirationDate' | 'refreshToken' | 'idToken'
>;

export type AuthStoreState = {
  isAuthenticated: boolean;
  tokens: AuthTokens | undefined;
  user: AuthUser | undefined;
  setTokens: (tokens: AuthTokens | undefined) => void;
  setUser: (user: AuthUser | undefined) => void;
  setIsAuthenticated: (isAuthenticated: boolean) => void;
  clearState: () => void;
};

export const useAuthStore = create<AuthStoreState>()(
  zustandFlipper(
    persist(
      (set) => ({
        isAuthenticated: false,
        tokens: undefined,
        user: undefined,
        setTokens: (tokens: AuthTokens | undefined) => set({ tokens }),
        setUser: (user: AuthUser | undefined) => set({ user }),
        setIsAuthenticated: (isAuthenticated: boolean) => set({ isAuthenticated }),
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
