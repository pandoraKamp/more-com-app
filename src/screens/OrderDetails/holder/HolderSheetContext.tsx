import { createContext, useContext } from 'react';

export type HolderSheetContextValue = {
  openHolderSheet: (contentId: string, ticketId: number) => void;
};

export const HolderSheetContext = createContext<HolderSheetContextValue | null>(null);

/** Null where no HolderSheetProvider is mounted (outside a TicketCarousel). */
export function useHolderSheet(): HolderSheetContextValue | null {
  return useContext(HolderSheetContext);
}
