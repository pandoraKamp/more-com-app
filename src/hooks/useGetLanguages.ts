import { useEffect, useRef, useState } from 'react';
import { ILanguage, tx } from '@transifex/native';
import NetInfo from '@react-native-community/netinfo';

export const useGetLanguages = (options?: { loadingDelay?: number }) => {
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const fetched = useRef(false);

  const load = async (mounted: { current: boolean }) => {
    try {
      setIsLoading(true);
      const lang = await tx.getLanguages();
      if (mounted.current) {
        setLanguages(lang);
        fetched.current = true;
      }
    } finally {
      if (options?.loadingDelay) {
        setTimeout(() => mounted.current && setIsLoading(false), options.loadingDelay);
      } else if (mounted.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    const mounted = { current: true };
    load(mounted);

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && !fetched.current) {
        load(mounted);
      }
    });

    return () => {
      mounted.current = false;
      unsubscribe();
    };
  }, []);

  return { languages, isLoading };
};
