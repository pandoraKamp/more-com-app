import { Platform } from 'react-native';
import Config from 'react-native-config';
import { prefetchConfiguration, authorize, refresh, revoke } from 'react-native-app-auth';

import httpClient from './httpClient';
import { useUserStore } from '@store';
import handleDeleteVisitorToken from '../helpers/deleteToken';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';

const config = {
  issuer: Config.AUTH_ISSUER,
  clientId: Config.AUTH_CLIENT_ID,
  redirectUrl: Config.AUTH_REDIRECT_URL,
  scopes: Config.AUTH_SCOPES ? Config.AUTH_SCOPES.split(',') : ['openid', 'profile', 'email'],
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
  } catch (error: any) {
    // Check if the error is due to an invalid/expired refresh token
    const errorMessage = error?.message || '';
    const errorDescription = error?.error_description || error?.description || '';

    // Only return false (indicating invalid token) for authentication errors
    if (
      errorMessage.includes('invalid_grant') ||
      errorDescription.includes('invalid_grant') ||
      errorMessage.includes('Token expired') ||
      errorDescription.includes('expired')
    ) {
      console.log('Refresh token is invalid or expired');
      return false;
    }

    // For network errors or other temporary issues, throw the error
    // so the calling code can decide how to handle it
    console.warn('Token refresh failed due to network or temporary error:', errorMessage);
    throw error;
  }
}

export async function login() {
  const language = useUserStore.getState().selectedLanguage?.code || 'en';
  try {
    const response = await authorize({
      ...config,
      additionalParameters: { prompt: 'login', culture: language },
      iosPrefersEphemeralSession: true,
    });
    // Attempt to delete visitor token but don't block login if it fails
    try {
      await Promise.race([
        handleDeleteVisitorToken(),
        // wait 3 seconds max
        new Promise((resolve) => setTimeout(resolve, 3000)),
      ]);
    } catch (error) {
      console.warn('Failed to delete visitor token, continuing with login:', error);
    }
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

export const getUserCookie = async ({
  AccessToken,
  IdToken,
  RefreshToken,
}: {
  AccessToken: string;
  IdToken: string;
  RefreshToken: string;
}) => {
  const payload = {
    accessToken: AccessToken,
    idToken: IdToken,
    refreshToken: RefreshToken,
  };

  try {
    const response = await httpClient.post(`${Config.BASE_URL_HOME_API}/_api/onboarding/token-signin`, payload, {});

    // Validate the response - if it's HTML (login page), the auth failed
    const data = response.data;
    console.log('getUserCookie response type:', typeof data, 'starts with:', typeof data === 'string' ? data.substring(0, 50) : 'not a string');

    if (typeof data === 'string') {
      const trimmedData = data.trim();
      // Check for HTML response (indicates auth failure with redirect to login)
      if (trimmedData.startsWith('<!DOCTYPE') || trimmedData.startsWith('<html')) {
        throw new Error('Authentication failed: received login page instead of auth cookie');
      }
    }
    return response.data;
  } catch (error: any) {
    logEvent('get_cookie_failed', formatApiErrorParams(error, payload));
    throw error;
  }
};
