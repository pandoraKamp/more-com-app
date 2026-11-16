import { createContext, useCallback, useContext, useRef, useState } from 'react';

interface CarouselAlignmentContextValue {
  reportHeight: (key: string, index: number, height: number) => void;
  getMinHeight: (key: string) => number | undefined;
}

const CarouselAlignmentContext = createContext<CarouselAlignmentContextValue | null>(null);
const CarouselIndexContext = createContext<number>(0);

export const useCarouselAlignment = (): CarouselAlignmentContextValue => {
  const ctx = useContext(CarouselAlignmentContext);
  const index = useContext(CarouselIndexContext);
  const noop = useCallback(() => undefined, []);

  if (!ctx) return { reportHeight: noop, getMinHeight: noop };

  return {
    reportHeight: (key, height) => ctx.reportHeight(key, index, height),
    getMinHeight: ctx.getMinHeight,
  };
};

export const useCarouselSection = (key: string) => {
  const { reportHeight, getMinHeight } = useCarouselAlignment();
  return {
    minHeight: getMinHeight(key),
    onLayout: (e: { nativeEvent: { layout: { height: number } } }) =>
      reportHeight(key, e.nativeEvent.layout.height),
  };
};

export const CarouselIndexProvider = CarouselIndexContext.Provider;

/**
 * @param resetKey Changes whenever the carousel content changes in a way that can affect layout
 * (e.g. ticket status after pull-to-refresh). Sections that already have `minHeight` applied
 * report that stretched height, so old measurements can't shrink on their own. On a new key
 * all measurements are dropped and the cards must remount (see TicketCarousel) to report their
 * natural heights again.
 */
export const useCarouselAlignmentProvider = (resetKey: string) => {
  const heightsRef = useRef<Record<string, Record<number, number>>>({});
  const [maxHeights, setMaxHeights] = useState<Record<string, number>>({});
  const [prevResetKey, setPrevResetKey] = useState(resetKey);

  if (prevResetKey !== resetKey) {
    heightsRef.current = {};
    setPrevResetKey(resetKey);
    setMaxHeights({});
  }

  const reportHeight = useCallback((key: string, index: number, height: number) => {
    if (!heightsRef.current[key]) heightsRef.current[key] = {};
    heightsRef.current[key][index] = height;
    const max = Math.max(...Object.values(heightsRef.current[key]));
    setMaxHeights((prev) => (max !== prev[key] ? { ...prev, [key]: max } : prev));
  }, []);

  const getMinHeight = useCallback((key: string) => maxHeights[key], [maxHeights]);

  const value: CarouselAlignmentContextValue = { reportHeight, getMinHeight };

  return { value, Provider: CarouselAlignmentContext.Provider };
};
