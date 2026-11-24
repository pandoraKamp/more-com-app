import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { create } from 'zustand';

import { useAuthStore, useOrdersStore } from '@store';
import { getShareStatus } from '../../../api/ticketShares';
import { isShareTicketsEnabled } from '../../../helpers/shareTicketsFlag';
import { getOwnerLabel, OwnerLabel } from '../../../helpers/ticketShareRules';
import { ORDER_STATUS } from '../../../constants/orderDetails';
import { OrderTicket } from '../../../types/orderDetails';
import { ShareStatus } from '../../../types/ticketShares';

interface ShareStatusState {
  contentId: string | null;
  status: ShareStatus | null;
  // The order whose status request is in flight; the Manage menu shows its skeleton while it is the order on screen
  loadingContentId: string | null;
}

export const useShareStatusStore = create<ShareStatusState>(() => ({
  contentId: null,
  status: null,
  loadingContentId: null,
}));

// Only the newest request may write the store; a reset bumps it too, so answers sent before it are dropped.
let latestRequest = 0;

// completeLogout does not clear this store (useAuthStore.ts:75-80), so any sign-in or sign-out empties it.
useAuthStore.subscribe((state, previous) => {
  if (state.isAuthenticated === previous.isAuthenticated) return;
  latestRequest += 1;
  useShareStatusStore.setState({ contentId: null, status: null, loadingContentId: null });
});

/**
 * Loads the owner's share status into the store. A failure keeps the store and returns the status it holds for this
 * order, or null when it holds none.
 */
export const refreshShareStatus = async (contentId: string): Promise<ShareStatus | null> => {
  latestRequest += 1;
  const request = latestRequest;
  useShareStatusStore.setState({ loadingContentId: contentId });
  try {
    const status = await getShareStatus(contentId);
    if (request === latestRequest) useShareStatusStore.setState({ contentId, status, loadingContentId: null });
    return status;
  } catch {
    if (request === latestRequest) useShareStatusStore.setState({ loadingContentId: null });
    const current = useShareStatusStore.getState();
    return current.contentId === contentId ? current.status : null;
  }
};

/** Refreshes the status on focus while the order is completed; `enabled` re-reads it on its rising edge. */
export const useShareStatus = (contentId: string | undefined, enabled: boolean): void => {
  const isCompleted = useOrdersStore((state) => state.orderDetails?.status === ORDER_STATUS.COMPLETED);
  useFocusEffect(
    useCallback(() => {
      if (enabled && isCompleted && contentId && isShareTicketsEnabled()) {
        refreshShareStatus(contentId);
      }
    }, [contentId, enabled, isCompleted]),
  );
};

/** The status of the order on screen, or null when the flag is off or the store holds another order. */
export const useShareStatusValue = (): ShareStatus | null => {
  const orderContentId = useOrdersStore((state) => state.contentId);
  const status = useShareStatusStore((state) => (state.contentId === orderContentId ? state.status : null));
  return status && isShareTicketsEnabled() ? status : null;
};

/** True while the status of the order on screen loads for the first time; a refresh of a loaded status is silent. */
export const useShareStatusLoading = (): boolean => {
  const orderContentId = useOrdersStore((state) => state.contentId);
  const isLoading = useShareStatusStore(
    (state) => state.loadingContentId === orderContentId && state.contentId !== orderContentId,
  );
  return isLoading && isShareTicketsEnabled();
};

export const useOwnerLabel = (ticket: OrderTicket | undefined): OwnerLabel =>
  getOwnerLabel(ticket, useShareStatusValue());
