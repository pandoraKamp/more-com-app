import { useMutation } from '@tanstack/react-query';
import dayjs from 'dayjs';
import Toast from 'react-native-toast-message';

import { getOrderDetails, getOrderTickets, linkOrderToUser } from '@api';
import { useUserStore } from '@store';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { logEvent, formatApiErrorParams } from '../../helpers/analyticsHelper';
import { logBreadcrumb } from '../../helpers/breadcrumbs';
import { mapOrderDetails, mapOrderTickets } from '../../mappings/getOrderDetails';
import { OrderDetailsToastTypes } from '../../constants/toast';

export type LinkOrderSummary = {
  eventName: string;
  imageUrl: string;
  displayDate: string;
  venueName: string;
  ticketsCount: number;
  productsCount: number;
  amount: string;
};

/**
 * Loads the order and its first ticket image. A tickets failure only loses the image.
 */
const fetchSummary = async (contentId: string, language: string): Promise<LinkOrderSummary> => {
  const [order, tickets] = await Promise.all([
    getOrderDetails(contentId).then(mapOrderDetails),
    getOrderTickets(contentId)
      .then(mapOrderTickets)
      .catch(() => []),
  ]);

  const displayDate = order.customDate
    ? order.customTime
      ? `${order.customDate}, ${order.customTime}`
      : order.customDate
    : dayjs(order.eventDateTime).locale(language).format('D MMM YYYY, HH:mm');

  return {
    eventName: order.eventName,
    imageUrl: tickets[0]?.imageUrl ?? '',
    displayDate,
    venueName: order.venueName,
    ticketsCount: order.totalTickets,
    productsCount: order.totalProducts,
    amount: order.outstandingAmount,
  };
};

export const useLinkOrder = () => {
  const language = useUserStore((s) => s.selectedLanguage.code);

  const orderMutation = useMutation({
    mutationFn: (contentId: string) => fetchSummary(contentId, language),
    onError: (error, contentId) => {
      logEvent('link_order_details_failed', formatApiErrorParams(error, { contentId }));
      logBreadcrumb('LinkOrderScreen: order fetch failed', {
        category: 'error',
        level: 'error',
        metadata: { contentId },
      });
    },
  });

  const linkMutation = useMutation({
    mutationFn: (contentId: string) => linkOrderToUser(contentId),
    onError: (error, contentId) => {
      logEvent('link_order_failed', formatApiErrorParams(error, { contentId }));
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  return {
    summary: orderMutation.data,
    isLoadingOrder: orderMutation.isIdle || orderMutation.isPending,
    isOrderError: orderMutation.isError,
    hasOrderSettled: orderMutation.isSuccess || orderMutation.isError,
    fetchOrder: orderMutation.mutate,
    linkOrder: linkMutation.mutate,
    resetLink: linkMutation.reset,
    isLinking: linkMutation.isPending,
    isLinked: linkMutation.isSuccess,
  };
};
