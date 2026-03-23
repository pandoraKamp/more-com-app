import { useAuthStore, useUserStore } from '@store';
import { User } from '@types';
import Config from 'react-native-config';

import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';
import httpClient from './httpClient';

export const fetchUser = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }
  try {
    const response = await httpClient.get<User>(`${Config.BASE_URL_LOGIN}/api/Users`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    // Declaratively set user in store when fetched
    useUserStore.getState().setUser(response.data);

    return response.data;
  } catch (error: any) {
    logEvent('get_user_failed', formatApiErrorParams(error));
    console.error('[User API] Error fetching user:', error.response?.data || error.message);
  }
};

export const updateUser = async (user?: Partial<User>, imageUri?: string) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }

  const payload = {
    update_FirstName: user?.firstName !== undefined,
    FirstName: user?.firstName ?? '',
    update_LastName: user?.lastName !== undefined,
    LastName: user?.lastName ?? '',
    update_Phonenumber: user?.phonenumber !== undefined,
    Phonenumber: user?.phonenumber ?? '',
    update_BirthDate: user?.birthDate !== undefined,
    BirthDate: user?.birthDate ?? '',
    update_Locale: user?.locale !== undefined,
    locale: user?.locale ?? '',
    profilePhoto: user?.profilePhoto ?? undefined,
    update_profilePhoto: user?.update_profilePhoto,
  };

  try {
    const response = await httpClient.put<User>(`${Config.BASE_URL_LOGIN}/api/Users`, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data;
  } catch (error: any) {
    logEvent('update_user_failed', formatApiErrorParams(error, payload));
    console.error('[User API] Error updating user:', error.response?.data || error.message);
    throw new Error('Failed to update user');
  }
};

export const deleteUser = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }
  try {
    const response = await httpClient.delete<User>(`${Config.BASE_URL_LOGIN}/api/Users`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('delete_user_failed', formatApiErrorParams(error));
    console.error('[User API] Error deleting user:', error.response?.data || error.message);
    throw error;
  }
};
