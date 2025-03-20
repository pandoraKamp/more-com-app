import { AuthorizeResult } from 'react-native-app-auth';
import { create } from 'zustand';
import { StateStorage, persist, createJSONStorage } from 'zustand/middleware';
import zustandFlipper from 'react-native-flipper-zustand';
import { MMKV } from 'react-native-mmkv';
import { initializeMMKVFlipper } from 'react-native-mmkv-flipper-plugin';
import { login, logout, refreshUserToken } from '@api';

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

export type AuthStoreState = {
  isAuthenticated: boolean;
  tokens?: AuthorizeResult;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

export const useAuthStore = create<AuthStoreState>()(
  zustandFlipper(
    persist(
      (set, get) => ({
        isAuthenticated: false,
        tokens: undefined,
        login: async () => {
          const result = await login();

          if (result) {
            set({ isAuthenticated: true, tokens: result });
          }
        },
        logout: async () => {
          const isAuthenticated = get().isAuthenticated;
          const tokens = get().tokens;

          if (isAuthenticated && tokens) {
            const result = await logout({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });

            if (result) {
              set({ isAuthenticated: false, tokens: undefined });
            }
          }
        },
        refresh: async () => {
          const tokens = get().tokens;

          if (tokens) {
            const result = await refreshUserToken({ refreshToken: tokens.refreshToken });

            if (result) {
              set({
                isAuthenticated: true,
                tokens: {
                  scopes: tokens.scopes,
                  authorizationCode: tokens.authorizationCode,
                  accessToken: result.accessToken,
                  refreshToken: result.refreshToken ?? tokens.refreshToken,
                  accessTokenExpirationDate: result.accessTokenExpirationDate,
                  idToken: result.idToken,
                  tokenType: result.tokenType,
                },
              });
            }
          }
        },
      }),
      {
        name: 'auth-storage',
        storage: createJSONStorage(() => mmkvStorage),
        partialize: (state) => ({ tokens: state.tokens }),
      },
    ),
  ),
);
