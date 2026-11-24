import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getEventProperties } from '@api';
import { useOrdersStore } from '@store';
import { getSharedOrder, getSharedTickets, ShareApiError } from '../../api/ticketShares';
import { mapEventProperties } from '../../mappings/getOrderDetails';
import { SHARE_ERROR } from '../../types/ticketShares';

export type Failure = 'inactive' | 'error' | null;
type SharedNavigation = NativeStackNavigationProp<any>;

/**
 * Reloads on focus (after the first one) and clears the order store when the screen is removed, so a late answer
 * cannot land in an owner screen opened after Back.
 */
const useLoadLifecycle = (
  navigation: SharedNavigation,
  load: () => Promise<void>,
  removedRef: MutableRefObject<boolean>,
) => {
  const { clearOrderDetails } = useOrdersStore();
  const skipFirstFocusRef = useRef(true);

  useEffect(() => {
    removedRef.current = false;
    load();
  }, [load, removedRef]);

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      if (skipFirstFocusRef.current) {
        skipFirstFocusRef.current = false;
        return;
      }
      load();
    });
    const unsubscribeRemove = navigation.addListener('beforeRemove', () => {
      removedRef.current = true;
      clearOrderDetails();
    });
    return () => {
      unsubscribeFocus();
      unsubscribeRemove();
    };
  }, [navigation, load, clearOrderDetails, removedRef]);
};

/** Loads the shared order and its tickets into the order store; returns what the screen needs to render them. */
export const useSharedOrderLoad = (shareId: string, navigation: SharedNavigation) => {
  const { setOrderDetails, setOrderTickets, setEventProperties, clearOrderDetails } = useOrdersStore();
  const [sharedBy, setSharedBy] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [failure, setFailure] = useState<Failure>(null);
  const requestRef = useRef(0);
  const removedRef = useRef(false);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    // A late answer must not land in an owner screen opened after Back, or under a newer shareId
    const isCurrent = () => requestId === requestRef.current && !removedRef.current;
    clearOrderDetails();
    setIsLoading(true);
    setFailure(null);
    try {
      const [order, tickets] = await Promise.all([getSharedOrder(shareId), getSharedTickets(shareId)]);
      if (!isCurrent()) return;
      setOrderDetails(order.orderDetails);
      setOrderTickets(tickets);
      setSharedBy(order.sharedBy);
      setIsLoading(false);
      setHasLoaded(true);
      // The Useful information sheet renders only the store's eventProperties; a failure here leaves the rest as loaded
      if (order.orderDetails.eventId) {
        getEventProperties(order.orderDetails.eventId)
          .then(mapEventProperties)
          .then((properties) => {
            if (isCurrent()) setEventProperties(properties);
          })
          .catch((error) => console.warn('[SharedOrder] Event properties failed:', error));
      }
    } catch (error) {
      if (!isCurrent()) return;
      // A cancelled share answers 403 32001
      setFailure(error instanceof ShareApiError && error.code === SHARE_ERROR.NOT_OWNER ? 'inactive' : 'error');
    }
  }, [shareId, clearOrderDetails, setOrderDetails, setOrderTickets, setEventProperties]);

  useLoadLifecycle(navigation, load, removedRef);

  return { sharedBy, isLoading, hasLoaded, failure, load };
};
