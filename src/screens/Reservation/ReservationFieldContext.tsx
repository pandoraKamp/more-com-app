import React, { createContext, useCallback, useContext, useRef } from 'react';
import { View } from 'react-native';

type FieldRefMap = Map<string, React.RefObject<View>>;

type ContextType = {
  registerField: (name: string, ref: React.RefObject<View>) => void;
  getFieldRef: (name: string) => React.RefObject<View> | undefined;
};

const ReservationFieldContext = createContext<ContextType>({
  registerField: () => {},
  getFieldRef: () => undefined,
});

export const ReservationFieldProvider = ({ children }: { children: React.ReactNode }) => {
  const fieldRefs = useRef<FieldRefMap>(new Map());

  const registerField = useCallback((name: string, ref: React.RefObject<View>) => {
    fieldRefs.current.set(name, ref);
  }, []);

  const getFieldRef = useCallback((name: string) => {
    return fieldRefs.current.get(name);
  }, []);

  return (
    <ReservationFieldContext.Provider value={{ registerField, getFieldRef }}>
      {children}
    </ReservationFieldContext.Provider>
  );
};

export const useReservationFieldContext = () => useContext(ReservationFieldContext);
