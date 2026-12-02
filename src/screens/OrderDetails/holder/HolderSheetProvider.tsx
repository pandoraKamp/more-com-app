import React, { useCallback, useMemo, useState } from 'react';

import { HolderSheetContext, type HolderSheetContextValue } from './HolderSheetContext';
import TicketHolderSheet from './TicketHolderSheet';
import { holderRouteFor, type HolderRoute } from './holderRoute';
import { useSharedOrder } from '../SharedOrderContext';

type HolderSheetTarget = { route: HolderRoute; ticketId: number };

/**
 * Owns the "Ticket information" sheet of the Order Details screen. `openHolderSheet` mounts a fresh sheet
 * for one ticket; `onSaved` runs once that ticket is saved, or turns out to be no longer fillable.
 * On a recipient's shared order the sheet reads and saves through the share, never a contentId.
 */
export default function HolderSheetProvider(props: {
  onSaved: () => void;
  children: React.ReactNode;
}): React.JSX.Element {
  const { onSaved, children } = props;
  const shareId = useSharedOrder()?.shareId;
  const [target, setTarget] = useState<HolderSheetTarget | null>(null);

  const openHolderSheet = useCallback(
    (contentId: string, ticketId: number) => {
      setTarget({ route: holderRouteFor(shareId, contentId), ticketId });
    },
    [shareId],
  );
  const value = useMemo<HolderSheetContextValue>(() => ({ openHolderSheet }), [openHolderSheet]);

  // The sheet has already dismissed itself; its onDismiss clears the target, as a swipe or backdrop close does.
  const handleDismiss = useCallback(() => setTarget(null), []);

  return (
    <HolderSheetContext.Provider value={value}>
      {children}
      {target ? (
        <TicketHolderSheet
          key={target.ticketId}
          route={target.route}
          ticketId={target.ticketId}
          onDone={onSaved}
          onDismiss={handleDismiss}
        />
      ) : null}
    </HolderSheetContext.Provider>
  );
}
