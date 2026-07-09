import Config from 'react-native-config';
import CookieManager from '@react-native-cookies/cookies';

import { useAuthStore, useEventStore } from '@store';
import httpClient from './httpClient';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';

export const getFavourites = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    throw new Error('Access token is missing');
  }

  try {
    const response = await httpClient.get(`${Config.BASE_URL_HOME_API}/_api/favourites`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_favorites_failed', formatApiErrorParams(error));
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};

export const addFavourite = async (eventId: number) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const events = useEventStore.getState().events;
  const event = events.byId[eventId];
  const cmsNodeId = event?.cmsNodeId;

  if (!accessToken) {
    throw new Error('Access token is missing');
  }
  if (!cmsNodeId) throw new Error('Event not found');

  try {
    const response = await httpClient.post(`${Config.BASE_URL_HOME_API}/_api/favourites/${cmsNodeId}`, null, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('add_favorite_failed', formatApiErrorParams(error, { eventId, cmsNodeId }));
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteFavourite = async (eventId: number) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const events = useEventStore.getState().events;
  const event = events.byId[eventId];
  const cmsNodeId = event?.cmsNodeId;

  if (!accessToken) {
    throw new Error('Access token is missing');
  }
  if (!cmsNodeId) throw new Error('Event not found');

  try {
    const response = await httpClient.delete(`${Config.BASE_URL_HOME_API}/_api/favourites/${cmsNodeId}`, undefined, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('delete_favorite_failed', formatApiErrorParams(error, { eventId, cmsNodeId }));
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};

export const getFavouriteArtist = async (nodeId: number) => {
  const { authCookie, tokens } = useAuthStore.getState();

  if (!tokens?.accessToken) {
    throw new Error('Authentication required. Please log in again.');
  }

  // Set auth cookie in native CookieManager
  if (authCookie) {
    await CookieManager.set(Config.BASE_URL_HOME_API, {
      name: Config.AUTH_COOKIE,
      value: authCookie,
      domain: Config.COOKIE_DOMAIN,
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }

  // Get all cookies from CookieManager and build cookie header
  const cookies = await CookieManager.get(Config.BASE_URL_HOME_API);
  const cookieHeader = Object.entries(cookies)
    .map(([name, cookie]) => `${name}=${cookie.value}`)
    .join('; ');

  const headers = {
    Authorization: `Bearer ${tokens.accessToken}`,
    Cookie: cookieHeader,
  };

  try {
    const response = await httpClient.get(`${Config.BASE_URL_HOME_API}/_api/artists/${nodeId}/follow`, {
      headers,
      withCredentials: true,
    });
    return response.data;
  } catch (error: any) {
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};

export const addFavouriteArtist = async (nodeId: number) => {
  const { authCookie, tokens } = useAuthStore.getState();

  if (!tokens?.accessToken) {
    throw new Error('Authentication required. Please log in again.');
  }

  // Set auth cookie in native CookieManager
  if (authCookie) {
    await CookieManager.set(Config.BASE_URL_HOME_API, {
      name: Config.AUTH_COOKIE,
      value: authCookie,
      domain: Config.COOKIE_DOMAIN,
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }

  // Get all cookies from CookieManager and build cookie header
  const cookies = await CookieManager.get(Config.BASE_URL_HOME_API);
  const cookieHeader = Object.entries(cookies)
    .map(([name, cookie]) => `${name}=${cookie.value}`)
    .join('; ');

  const headers = {
    Authorization: `Bearer ${tokens.accessToken}`,
    Cookie: cookieHeader,
  };

  try {
    const response = await httpClient.post(`${Config.BASE_URL_HOME_API}/_api/artists/${nodeId}/follow`, null, {
      headers,
      withCredentials: true,
    });
    return response.data;
  } catch (error: any) {
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteFavouriteArtist = async (nodeId: number) => {
  const { authCookie, tokens } = useAuthStore.getState();

  if (!tokens?.accessToken) {
    throw new Error('Authentication required. Please log in again.');
  }

  // Set auth cookie in native CookieManager
  if (authCookie) {
    await CookieManager.set(Config.BASE_URL_HOME_API, {
      name: Config.AUTH_COOKIE,
      value: authCookie,
      domain: Config.COOKIE_DOMAIN,
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }

  // Get all cookies from CookieManager and build cookie header
  const cookies = await CookieManager.get(Config.BASE_URL_HOME_API);
  const cookieHeader = Object.entries(cookies)
    .map(([name, cookie]) => `${name}=${cookie.value}`)
    .join('; ');

  const headers = {
    Authorization: `Bearer ${tokens.accessToken}`,
    Cookie: cookieHeader,
  };

  try {
    const response = await httpClient.delete(`${Config.BASE_URL_HOME_API}/_api/artists/${nodeId}/follow`, undefined, {
      headers,
      withCredentials: true,
    });
    return response.data;
  } catch (error: any) {
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};
