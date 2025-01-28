import { Platform } from 'react-native';
import Config from 'react-native-config';
import { prefetchConfiguration, authorize, refresh, revoke } from 'react-native-app-auth';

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

export async function refreshUserToken({ refreshToken }: { refreshToken: string }) {
  try {
    const response = await refresh(config, {
      refreshToken: refreshToken,
    });

    return response;
  } catch (error) {
    return false;
  }
}

export async function login() {
  try {
    const response = await authorize({
      ...config,
      additionalParameters: { prompt: 'login' },
      iosPrefersEphemeralSession: true,
    });

    // setIsAuthenticated(true);

    // setTokens({
    //   accessToken: response.accessToken,
    //   accessTokenExpirationDate: response.accessTokenExpirationDate,
    //   refreshToken: response.refreshToken,
    //   idToken: response.idToken,
    // });

    return response;
  } catch (error) {
    return false;
  }
}

export async function logout({ accessToken, refreshToken }: { accessToken: string; refreshToken: string }) {
  try {
    await revoke(config, {
      tokenToRevoke: accessToken,
      includeBasicAuth: true,
    });

    await revoke(config, {
      tokenToRevoke: refreshToken,
      includeBasicAuth: true,
    });
    return true;
  } catch (error) {
    return false;
  }
}
