import React, { useCallback, useMemo, useState } from 'react';

import { HolderSheetContext, type HolderSheetContextValue } from './HolderSheetContext';
import TicketHolderSheet from './TicketHolderSheet';

type HolderSheetTarget = { contentId: string; ticketId: number };

/**
 * Owns the "Ticket information" sheet of the Order Details screen. `openHolderSheet` mounts a fresh sheet
 * for one ticket; `onSaved` runs once that ticket is saved, or turns out to be no longer fillable.
 */
export default function HolderSheetProvider(props: {
  onSaved: () => void;
  children: React.ReactNode;
}): React.JSX.Element {
  const { onSaved, children } = props;
  const [target, setTarget] = useState<HolderSheetTarget | null>(null);

  const openHolderSheet = useCallback((contentId: string, ticketId: number) => {
    setTarget({ contentId, ticketId });
  }, []);
  const value = useMemo<HolderSheetContextValue>(() => ({ openHolderSheet }), [openHolderSheet]);

  // The sheet has already dismissed itself; its onDismiss clears the target, as a swipe or backdrop close does.
  const handleDismiss = useCallback(() => setTarget(null), []);

  return (
    <HolderSheetContext.Provider value={value}>
      {children}
      {target ? (
        <TicketHolderSheet
          key={`${target.contentId}:${target.ticketId}`}
          contentId={target.contentId}
          ticketId={target.ticketId}
          onDone={onSaved}
          onDismiss={handleDismiss}
        />
      ) : null}
    </HolderSheetContext.Provider>
  );
}
