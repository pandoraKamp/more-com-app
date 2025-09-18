import SelectLanguage from '@screens/Profile/Settings/SelectLanguage';
import { useAuthStore, useUserStore } from '@store';
import axios from 'axios';
import { NotificationEntity } from 'types/notifications';

type Count = {
  unreadCount: number;
  totalCount: number;
};
export const getCount = async ({ userId }: { userId: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<Count>('https://login.more.com/api/notifications/notification/count', {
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
  } catch (error) {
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
    const response = await axios.get<GetAll>('https://login.more.com/api/notifications/notification/page', {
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
  } catch (error) {
    console.log('failed to fetch notification count', error);
  }
};

export const getById = async ({ userId, notificationId }: { userId: string; notificationId: number }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const country = useUserStore.getState().selectedCountry ?? 'GR';
  const language = useUserStore.getState().selectedLanguage?.code ?? 'el';

  try {
    const response = await axios.get<NotificationEntity>('https://login.more.com/api/notifications/notification', {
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
  } catch (error) {
    console.log('failed to fetch notification count', error);
  }
};
