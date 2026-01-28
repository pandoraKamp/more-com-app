import axios from 'axios';
import Config from 'react-native-config';

import { useAuthStore, useUserStore } from '@store';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';

export const linkUnregistered = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const email = useUserStore.getState().user?.email;
  const [prefix, mobile] = useUserStore.getState().user?.phonenumber?.split(' ') ?? [];

  if (!accessToken) {
    throw new Error('Access token is missing');
  }

  try {
    const response = await axios.post(`${Config.BASE_URL_LOGIN}/api/Orders/Orders/link-unregistered`, null, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params: {
        email,
        mobile,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('link_unregistered_orders_failed', formatApiErrorParams(error, { email, mobile }));
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};

export const getOrders = async ({ isPast, page }: { isPast?: boolean; page?: number }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    throw new Error('Access token is missing');
  }

  try {
    const response = await axios.get(`${Config.BASE_URL_LOGIN}/api/Orders/Orders/page`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params: {
        pageNumber: page,
        past: isPast,
        pageSize: 20,
        expand: true,
      },
    });
    return response.data;
  } catch (error) {
    console.error('API error:', error.response?.data || error.message);
    throw error;
  }
};
