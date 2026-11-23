import { createContext, useContext } from 'react';

export type HolderSheetContextValue = {
  openHolderSheet: (contentId: string, ticketId: number) => void;
};

export const HolderSheetContext = createContext<HolderSheetContextValue | null>(null);

export function useHolderSheet(): HolderSheetContextValue {
  const value = useContext(HolderSheetContext);
  if (!value) {
    throw new Error('useHolderSheet must be used inside HolderSheetProvider');
  }
  return value;
}
