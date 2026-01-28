import axios from 'axios';
import Config from 'react-native-config';

import { useAuthStore, useUserStore } from '@store';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';

import { NotificationEntity } from 'types/notifications';

type Count = {
  unreadCount: number;
  totalCount: number;
};
export const getCount = async ({ userId }: { userId: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<Count>(`${Config.BASE_URL_LOGIN}/api/notifications/notification/count`, {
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
    console.log('failed to fetch notification count', error);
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

export const getAll = async ({ userId }: { userId: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';
  const language = useUserStore.getState().selectedLanguage?.code ?? 'el';

  try {
    const response = await axios.get<GetAll>(`${Config.BASE_URL_LOGIN}/api/notifications/notification/page`, {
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
        PageSize: 128,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_all_failed', formatApiErrorParams(error, { userId }));
    console.log('failed to fetch notification count', error);
  }
};

export const getById = async ({ userId, notificationId }: { userId: string; notificationId: number }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';
  const language = useUserStore.getState().selectedLanguage?.code ?? 'el';

  try {
    const response = await axios.get<NotificationEntity>(`${Config.BASE_URL_LOGIN}/api/notifications/notification`, {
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
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_by_id_failed', formatApiErrorParams(error, { userId, notificationId }));
    console.log('failed to fetch notification count', error);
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
  try {
    const response = await axios.put<NotificationEntity>(
      `${Config.BASE_URL_LOGIN}/api/notifications/token`,
      payload,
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
  } catch (error) {
    console.log('failed to sendfcmToken', error);
  }
};

export const deleteFcmToken = async ({ userId, fcmToken }: { userId: string; fcmToken: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  try {
    const response = await axios.delete<NotificationEntity>(`${Config.BASE_URL_LOGIN}/api/notifications/token`, {
      headers: accessToken
        ? {
            Authorization: `Bearer ${accessToken}`,
          }
        : {},
      params: {
        UserId: userId,
      },
      data: {
        DeviceToken: fcmToken,
      },
    });
    return response.data;
  } catch (error) {
    console.log('failed to delete fcmToken', error);
  }
};