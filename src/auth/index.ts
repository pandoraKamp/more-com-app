import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Config from 'react-native-config';
import { prefetchConfiguration, authorize, refresh, revoke, AuthorizeResult } from 'react-native-app-auth';
import { MMKV, useMMKVListener } from 'react-native-mmkv';
import axios from 'axios';
import Intercom from '@intercom/intercom-react-native';
import { AuthUser } from '@types';
import { getUserLocale } from '@utils/localizationUtils';

const config = {
  issuer: Config.AUTH_ISSUER,
  clientId: Config.AUTH_CLIENT_ID,
  redirectUrl: Config.AUTH_REDIRECT_URL,
  scopes: Config.AUTH_SCOPES.split(','),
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
  const [authUser, setAuthUser] = useState<AuthUser>();

  useMMKVListener((key) => {
    const storedAuthState = authStorage.getString(key);
    setIsAuthenticated(!!storedAuthState);
  }, authStorage);

  const updateUserParameters = useCallback(async () => {
    const userLocale = getUserLocale();
    try {
      await Intercom.updateUser({
        languageOverride: userLocale.languageCode,
        customAttributes: {
          language_override: userLocale.languageCode,
          selected_country: userLocale.countryCode,
        },
      });
    } catch (error) {
      throw error;
    }
  }, []);

  useEffect(() => {
    (async () => {
      if (authUser) {
        try {
          await Intercom.loginUserWithUserAttributes({
            email: authUser.preferred_username,
            userId: authUser.sub,
            name: authUser.name,
          });

          await updateUserParameters();
        } catch (error) {
          console.log(error);
        }
      } else {
        try {
          await Intercom.loginUnidentifiedUser();

          await updateUserParameters();
        } catch (error) {
          console.log(error);
        }
      }
    })();
  }, [authUser, updateUserParameters]);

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

      const user = await axios.get<AuthUser>('https://preview-login.more.com/connect/userinfo', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      setAuthUser(user.data);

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

  return { isAuthenticated, authUser, login, logout };
}
