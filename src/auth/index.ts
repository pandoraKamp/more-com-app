import { Platform } from 'react-native';
import { prefetchConfiguration, authorize, refresh, revoke } from 'react-native-app-auth';
import { MMKV } from 'react-native-mmkv';

const config = {
  issuer: 'https://preview-login.more.com',
  clientId: 'interactive.public',
  redirectUrl: 'io.identityserver.demo:/oauthredirect',
  scopes: ['openid', 'profile', 'ProfileAPI', 'offline_access'],
  warmAndPrefetchChrome: true,
};

if (Platform.OS === 'android') {
  prefetchConfiguration(config);
}

const authStorage = new MMKV({
  id: 'token-storage',
  encryptionKey: 'to_be_replaced',
});

export async function authorizeUser() {
  try {
    const { accessToken, accessTokenExpirationDate, refreshToken, idToken } = await authorize({
      ...config,
      additionalParameters: { prompt: 'login' },
      iosPrefersEphemeralSession: true,
    });

    authStorage.set('auth.accessToken', accessToken);
    authStorage.set('auth.accessTokenExpirationDate', accessTokenExpirationDate);
    authStorage.set('auth.refreshToken', refreshToken);
    authStorage.set('auth.idToken', idToken);

    return true;
  } catch (error) {
    return false;
  }
}

export async function refreshUserToken() {
  try {
    const storedRefreshToken = authStorage.getString('auth.refreshToken');

    if (storedRefreshToken) {
      const { accessToken, accessTokenExpirationDate, refreshToken, idToken } = await refresh(config, {
        refreshToken: storedRefreshToken,
      });

      authStorage.set('auth.accessToken', accessToken);
      authStorage.set('auth.accessTokenExpirationDate', accessTokenExpirationDate);
      authStorage.set('auth.refreshToken', refreshToken ?? '');
      authStorage.set('auth.idToken', idToken);

      return true;
    }

    return false;
  } catch (error) {
    return false;
  }
}

export async function revokeUserToken() {
  try {
    const storedAccessToken = authStorage.getString('auth.accessToken');
    const storedRefreshToken = authStorage.getString('auth.refreshToken');

    if (storedAccessToken && storedRefreshToken) {
      await revoke(config, {
        tokenToRevoke: storedAccessToken,
      });

      await revoke(config, {
        tokenToRevoke: storedRefreshToken,
      });
    }

    return true;
  } catch (error) {
    return false;
  }
}

export function getAccessToken() {
  return authStorage.getString('auth.accessToken');
}
