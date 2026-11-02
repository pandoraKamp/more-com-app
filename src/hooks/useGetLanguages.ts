import { useEffect, useState } from 'react';
import { ILanguage, tx } from '@transifex/native';

export const useGetLanguages = (options?: { loadingDelay?: number }) => {
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const lang = await tx.getLanguages();
        if (mounted) setLanguages(lang);
      } finally {
        if (options?.loadingDelay) {
          setTimeout(() => mounted && setIsLoading(false), options.loadingDelay);
        } else if (mounted) {
          setIsLoading(false);
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  return { languages, isLoading };
};
