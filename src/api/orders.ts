import Config from 'react-native-config';

import { useAuthStore, useUserStore } from '@store';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';
import { isShareTicketsEnabled } from '../helpers/shareTicketsFlag';
import httpClient from './httpClient';

export const linkUnregistered = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const email = useUserStore.getState().user?.email;
  const [, mobile] = useUserStore.getState().user?.phonenumber?.split(' ') ?? [];

  if (!accessToken) {
    throw new Error('Access token is missing');
  }

  try {
    // Build URL with query params since httpClient.post doesn't support params directly
    const params = new URLSearchParams();
    if (email) params.append('email', email);
    if (mobile) params.append('mobile', mobile);
    const url = `${Config.BASE_URL_LOGIN}/api/Orders/Orders/link-unregistered?${params.toString()}`;

    const response = await httpClient.post(url, null, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('link_unregistered_orders_failed', formatApiErrorParams(error, { email, mobile }));
    console.error('[Orders API] Error linking unregistered:', error.response?.data || error.message);
    throw error;
  }
};

export const getOrders = async ({ isPast, page }: { isPast?: boolean; page?: number }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    throw new Error('Access token is missing');
  }

  try {
    const response = await httpClient.get(`${Config.BASE_URL_LOGIN}/api/Orders/Orders/v2/page`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params: {
        prioritizeSeason: true,
        pageNumber: page,
        past: isPast,
        pageSize: 20,
        ...(isShareTicketsEnabled() && { includeShared: true }),
      },
    });
    return response.data;
  } catch (error: any) {
    console.error('[Orders API] Error fetching orders:', error.response?.data || error.message);
    throw error;
  }
};
