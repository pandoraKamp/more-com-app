import { useAuthStore, useEventStore, useUserStore } from '@store';
import httpClient from './httpClient';
import Config from 'react-native-config';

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
    const response = await httpClient.post(
      `${Config.BASE_URL_HOME_API}/_api/favourites/${cmsNodeId}`,
      null,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    return response.data;
  } catch (error: any) {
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
    const response = await httpClient.delete(`${Config.BASE_URL_HOME_API}/_api/favourites/${cmsNodeId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error: any) {
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};
