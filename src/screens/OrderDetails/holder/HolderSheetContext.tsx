import { createContext, useContext } from 'react';

export type HolderSheetContextValue = {
  openHolderSheet: (contentId: string, ticketId: number) => void;
};

export const HolderSheetContext = createContext<HolderSheetContextValue | null>(null);

/** Null where no HolderSheetProvider is mounted: a recipient's shared order (D16). */
export function useHolderSheet(): HolderSheetContextValue | null {
  return useContext(HolderSheetContext);
}
