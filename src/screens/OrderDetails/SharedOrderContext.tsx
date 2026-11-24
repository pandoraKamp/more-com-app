import React, { createContext, useContext } from 'react';

export interface SharedOrderValue {
  shareId: string;
  sharedBy: string;
}

const SharedOrderContext = createContext<SharedOrderValue | null>(null);

export const SharedOrderProvider = ({ value, children }: { value: SharedOrderValue; children: React.ReactNode }) => (
  <SharedOrderContext.Provider value={value}>{children}</SharedOrderContext.Provider>
);

export const useSharedOrder = (): SharedOrderValue | null => useContext(SharedOrderContext);
