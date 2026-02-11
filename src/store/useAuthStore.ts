import { AuthorizeResult } from 'react-native-app-auth';
import { create } from 'zustand';
import { StateStorage, persist, createJSONStorage } from 'zustand/middleware';
import zustandFlipper from 'react-native-flipper-zustand';
import { MMKV } from 'react-native-mmkv';
import { initializeMMKVFlipper } from 'react-native-mmkv-flipper-plugin';
import { login, logout, refreshUserToken } from '@api';
import { reactotronZustand } from '../config/ReactotronZustand';

import { getClaims } from '../helpers/decodeToken';
import useEventStore from './useEventsStore';
import { Claims } from '../types/authentication';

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
  isExternalAccount: boolean;
  tokens?: AuthorizeResult;
  authCookie?: string;
  setAuthCookie: (authCookie: string) => void;
  login: () => Promise<AuthorizeResult | false>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

export const useAuthStore = create<AuthStoreState>()(
  zustandFlipper(
    persist(
      reactotronZustand(
        (set, get) => ({
        isAuthenticated: false,
        isExternalAccount: false,
        tokens: undefined,
        authCookie: undefined,
        login: async () => {
          const result = await login();

          if (result) {
            const claims: Claims | null = getClaims(result?.accessToken);
            set({ isExternalAccount: claims?.idp !== 'local' });
            set({ isAuthenticated: true, tokens: result });
          }

          return result;
        },
        logout: async () => {
          const isAuthenticated = get().isAuthenticated;
          const tokens = get().tokens;

          if (isAuthenticated && tokens) {
            const result = await logout({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });

            if (result) {
              set({ isAuthenticated: false, isExternalAccount: false, tokens: undefined, authCookie: undefined });
              // Note: Favorites are cleared by SignOutButton component
            }
          }
        },
        refresh: async () => {
          const tokens = get().tokens;

          if (tokens) {
            try {
              const result = await refreshUserToken({ refreshToken: tokens.refreshToken });

              if (result) {
                const claims: Claims | null = getClaims(result?.accessToken);

                // Always use the new refresh token if provided
                // OAuth2 servers use refresh token rotation for security
                const newRefreshToken = result.refreshToken ?? tokens.refreshToken;

                set({
                  isAuthenticated: true,
                  isExternalAccount: claims?.idp !== 'local',
                  tokens: {
                    scopes: tokens.scopes,
                    authorizationCode: tokens.authorizationCode,
                    accessToken: result.accessToken,
                    refreshToken: newRefreshToken,
                    accessTokenExpirationDate: result.accessTokenExpirationDate,
                    idToken: result.idToken,
                    tokenType: result.tokenType,
                  },
                });

                // Force persistence to ensure new refresh token is saved immediately
                // This prevents using stale refresh tokens on the next refresh call
                await new Promise(resolve => setTimeout(resolve, 100));
              } else {
                // result is false - token is truly invalid/expired
                console.log('Refresh token is invalid or expired, logging out user');
                const logout_result = await logout({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });

                if (logout_result) {
                  set({ isAuthenticated: false, isExternalAccount: false, tokens: undefined, authCookie: undefined });
                  // Clear favorites when token refresh fails
                  useEventStore.getState().setFavourites({ byId: {}, ids: [] });
                }
              }
            } catch (error) {
              // Network error or temporary issue - keep the user logged in
              // They'll be prompted to login when they actually try to use the app
              console.warn('Token refresh failed, keeping user logged in with existing tokens:', error);
            }
          }
        },
        setAuthCookie: (authCookie: string) => set({ authCookie }),
        }),
        'Auth Store'
      ),
      {
        name: 'auth-storage',
        storage: createJSONStorage(() => mmkvStorage),
        onRehydrateStorage: () => {
          console.log('Auth store hydration starts');
          return (state, error) => {
            if (error) {
              console.log('Auth store hydration error:', error);
            } else {
              console.log('Auth store hydration finished:', {
                isAuthenticated: state?.isAuthenticated,
                hasTokens: !!state?.tokens,
              });
            }
          };
        },
        partialize: (state) => ({
          tokens: state.tokens,
          isAuthenticated: state.isAuthenticated,
          isExternalAccount: state.isExternalAccount,
          authCookie: state.authCookie,
        }),
      },
    ),
  ),
);

// Trigger rehydration on module load (handles Android hot reload)
if (useAuthStore.persist?.rehydrate) {
  useAuthStore.persist.rehydrate();
}
