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

export const useCarouselAlignmentProvider = () => {
  const heightsRef = useRef<Record<string, Record<number, number>>>({});
  const [maxHeights, setMaxHeights] = useState<Record<string, number>>({});

  const reportHeight = useCallback((key: string, index: number, height: number) => {
    if (!heightsRef.current[key]) heightsRef.current[key] = {};
    heightsRef.current[key][index] = height;
    const max = Math.max(...Object.values(heightsRef.current[key]));
    setMaxHeights((prev) => (max > (prev[key] ?? 0) ? { ...prev, [key]: max } : prev));
  }, []);

  const getMinHeight = useCallback((key: string) => maxHeights[key], [maxHeights]);

  const value: CarouselAlignmentContextValue = { reportHeight, getMinHeight };

  return { value, Provider: CarouselAlignmentContext.Provider };
};
