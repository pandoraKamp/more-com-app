import Config from 'react-native-config';

import { useAuthStore, useUserStore } from '@store';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';
import httpClient from './httpClient';

import { NotificationEntity } from 'types/notifications';

type Count = {
  unreadCount: number;
  totalCount: number;
};

export const getCount = async ({ userId }: { userId: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await httpClient.get<Count>(`${Config.BASE_URL_LOGIN}/api/notifications/notification/count`, {
      headers: accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {},
      params: {
        UserId: userId,
        Platform: 2,
        Country: country,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_count_failed', formatApiErrorParams(error, { userId }));
    console.error('[Notifications API] Error fetching count:', error.response?.data || error.message);
  }
};

export type GetAll = {
  notifications: NotificationEntity[];
  pagination: PaginatedResponse;
};

type PaginatedResponse = {
  totalPages: number;
  currentPage: number;
};

export type NotificationPreference = {
  label: string;
  push: boolean;
  email: boolean;
  canDisable: boolean;
};

export type GetPreferencesResponse = {
  hasDeviceTokens: boolean;
  preferences: NotificationPreference[];
};

export type UpdatePreferencesPayload = {
  preferences: NotificationPreference[];
};

export const getAll = async ({ userId }: { userId: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';
  const language = useUserStore.getState().selectedLanguage?.code ?? 'el';

  try {
    const response = await httpClient.get<GetAll>(`${Config.BASE_URL_LOGIN}/api/notifications/notification/page`, {
      headers: accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {},
      params: {
        UserId: userId,
        Platform: 2,
        Country: country,
        Language: language,
        PageSize: 50,
        PageNumber: 1,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_all_failed', formatApiErrorParams(error, { userId }));
    console.error('[Notifications API] Error fetching all:', error.response?.data || error.message);
  }
};

export const getById = async ({ userId, notificationId }: { userId: string; notificationId: number }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';
  const language = useUserStore.getState().selectedLanguage?.code ?? 'el';

  try {
    const response = await httpClient.get<NotificationEntity>(
      `${Config.BASE_URL_LOGIN}/api/notifications/notification`,
      {
        headers: accessToken
          ? {
              Authorization: `Bearer ${accessToken}`,
            }
          : {},
        params: {
          UserId: userId,
          NotificationId: notificationId,
          Platform: 2,
          Country: country,
          Language: language,
        },
      },
    );
    return response.data;
  } catch (error: any) {
    logEvent('get_by_id_failed', formatApiErrorParams(error, { userId, notificationId }));
    console.error('[Notifications API] Error fetching by id:', error.response?.data || error.message);
  }
};

export const sendFcmToken = async ({ userId, fcmToken }: { userId: string; fcmToken: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';
  const language = useUserStore.getState().selectedLanguage?.code ?? 'el';
  const payload = {
    DeviceToken: fcmToken,
    Country: country,
    language: language,
  };

  // Build URL with query params since httpClient.put doesn't support params directly
  const params = new URLSearchParams();
  params.append('UserId', userId);
  const url = `${Config.BASE_URL_LOGIN}/api/notifications/token?${params.toString()}`;

  try {
    const response = await httpClient.put<NotificationEntity>(url, payload, {
      headers: accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {},
    });
    return response.data;
  } catch (error: any) {
    console.error('[Notifications API] Error sending FCM token:', error.response?.data || error.message);
  }
};

export const deleteFcmToken = async ({ userId, fcmToken }: { userId: string; fcmToken: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  // Build URL with query params since httpClient.delete doesn't support body
  const params = new URLSearchParams();
  params.append('UserId', userId);
  params.append('DeviceToken', fcmToken);
  const url = `${Config.BASE_URL_LOGIN}/api/notifications/token?${params.toString()}`;

  try {
    const response = await httpClient.delete<NotificationEntity>(url, {
      headers: accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {},
    });
    return response.data;
  } catch (error: any) {
    console.error('[Notifications API] Error deleting FCM token:', error.response?.data || error.message);
  }
};

export const getPreferences = async ({ userId }: { userId: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.get<GetPreferencesResponse>(
      `${Config.BASE_URL_LOGIN}/api/notifications/notification/preferences`,
      {
        headers: accessToken
          ? {
              Authorization: `Bearer ${accessToken}`,
            }
          : {},
        params: {
          UserId: userId,
        },
      },
    );
    return response.data;
  } catch (error: any) {
    logEvent('get_preferences_failed', formatApiErrorParams(error, { userId }));
    console.error('[Notifications API] Error fetching preferences:', error.response?.data || error.message);
    throw error;
  }
};

export const updatePreferences = async ({
  userId,
  preferences,
}: {
  userId: string;
  preferences: NotificationPreference[];
}) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const payload: UpdatePreferencesPayload = {
    preferences,
  };

  // Build URL with query params since httpClient.put doesn't support params directly
  const params = new URLSearchParams();
  params.append('UserId', userId);
  const url = `${Config.BASE_URL_LOGIN}/api/notifications/notification/preferences?${params.toString()}`;

  try {
    const response = await httpClient.put<GetPreferencesResponse>(url, payload, {
      headers: accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {},
    });
    return response.data;
  } catch (error: any) {
    logEvent('update_preferences_failed', formatApiErrorParams(error, { userId }));
    console.error('[Notifications API] Error updating preferences:', error.response?.data || error.message);
    throw error;
  }
};
