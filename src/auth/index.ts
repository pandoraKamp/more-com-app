import { useState } from 'react';
import { Platform } from 'react-native';
import { prefetchConfiguration, authorize, refresh, revoke, AuthorizeResult } from 'react-native-app-auth';
import { MMKV, useMMKVListener } from 'react-native-mmkv';

const config = {
  issuer: 'https://preview-login.more.com',
  clientId: 'interactive.public',
  redirectUrl: 'io.identityserver.demo:/oauthredirect',
  scopes: ['openid', 'profile', 'ProfileAPI', 'offline_access'],
  warmAndPrefetchChrome: true,
};

export type AuthState = Pick<AuthorizeResult, 'accessToken' | 'accessTokenExpirationDate' | 'refreshToken' | 'idToken'>;

if (Platform.OS === 'android') {
  prefetchConfiguration(config);
}

const authStorage = new MMKV({
  id: 'token-storage',
  encryptionKey: 'to_be_replaced',
});

export function getAccessToken() {
  const storedAuthState = authStorage.getString('auth');

  return storedAuthState ? (JSON.parse(storedAuthState) as AuthState).accessToken : undefined;
}

export async function refreshUserToken() {
  try {
    const storedAuthState = authStorage.getString('auth');

    if (storedAuthState) {
      const storedRefreshToken = (JSON.parse(storedAuthState) as AuthState).refreshToken;

      const { accessToken, accessTokenExpirationDate, refreshToken, idToken } = await refresh(config, {
        refreshToken: storedRefreshToken,
      });

      authStorage.set(
        'auth',
        JSON.stringify({ accessToken, accessTokenExpirationDate, refreshToken: refreshToken ?? '', idToken }),
      );

      return true;
    }

    return false;
  } catch (error) {
    return false;
  }
}

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useMMKVListener((key) => {
    const storedAuthState = authStorage.getString(key);
    setIsAuthenticated(!!storedAuthState);
  }, authStorage);

  async function login() {
    try {
      const { accessToken, accessTokenExpirationDate, refreshToken, idToken } = await authorize({
        ...config,
        additionalParameters: { prompt: 'login' },
        iosPrefersEphemeralSession: true,
      });

      authStorage.set(
        'auth',
        JSON.stringify({ accessToken, accessTokenExpirationDate, refreshToken: refreshToken ?? '', idToken }),
      );

      return true;
    } catch (error) {
      return false;
    }
  }

  async function logout() {
    try {
      const storedAuthState = authStorage.getString('auth');

      if (storedAuthState) {
        const authState = JSON.parse(storedAuthState) as AuthState;

        await revoke(config, {
          tokenToRevoke: authState.accessToken,
          includeBasicAuth: true,
        });

        await revoke(config, {
          tokenToRevoke: authState.refreshToken,
          includeBasicAuth: true,
        });
      }

      authStorage.clearAll();

      return true;
    } catch (error) {
      return false;
    }
  }

  return { isAuthenticated, login, logout };
}
