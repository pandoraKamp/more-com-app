import { Platform } from 'react-native';
import Config from 'react-native-config';
import { prefetchConfiguration, authorize, refresh, revoke } from 'react-native-app-auth';
import { isAxiosError } from 'axios';
import { useAuthStore } from '@store';
import { fetchAuthUser } from '@api';

const config = {
  issuer: Config.AUTH_ISSUER,
  clientId: Config.AUTH_CLIENT_ID,
  redirectUrl: Config.AUTH_REDIRECT_URL,
  scopes: Config.AUTH_SCOPES.split(','),
  warmAndPrefetchChrome: true,
};

if (Platform.OS === 'android') {
  prefetchConfiguration(config);
}

export async function refreshUserToken() {
  try {
    const storedAuthState = useAuthStore.getState().tokens;

    if (storedAuthState) {
      const { accessToken, accessTokenExpirationDate, refreshToken, idToken } = await refresh(config, {
        refreshToken: storedAuthState.refreshToken,
      });

      useAuthStore
        .getState()
        .setTokens({ accessToken, accessTokenExpirationDate, refreshToken: refreshToken ?? '', idToken });

      return true;
    }

    return false;
  } catch (error) {
    console.log(error);
    return false;
  }
}

export function useAuth() {
  const { tokens, setTokens, setUser, setIsAuthenticated } = useAuthStore();

  async function login() {
    try {
      const { accessToken, accessTokenExpirationDate, refreshToken, idToken } = await authorize({
        ...config,
        additionalParameters: { prompt: 'login' },
        iosPrefersEphemeralSession: true,
      });

      setTokens({ accessToken, accessTokenExpirationDate, refreshToken, idToken });

      const authUser = await fetchAuthUser();

      if (authUser && !isAxiosError(authUser)) {
        setUser(authUser);
        setIsAuthenticated(true);
      }

      return true;
    } catch (error) {
      return false;
    }
  }

  async function logout() {
    try {
      if (tokens) {
        await revoke(config, {
          tokenToRevoke: tokens.accessToken,
          includeBasicAuth: true,
        });

        await revoke(config, {
          tokenToRevoke: tokens.refreshToken,
          includeBasicAuth: true,
        });
      }

      setTokens(undefined);
      setUser(undefined);
      setIsAuthenticated(false);

      return true;
    } catch (error) {
      return false;
    }
  }

  return { login, logout };
}
