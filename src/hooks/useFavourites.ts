import { useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import { previewApi } from '../api/favourites';
import { useAuthStore, useEventStore } from '@store';

type UseFavouritesOptions = {
  /** Auto-run on mount */
  autoLoad?: boolean;
};

type UseFavouritesReturn = {
  isLoading: boolean;
  refreshing: boolean;
  error: unknown;
  /** Fetch without touching `refreshing` flag */
  fetchFavourites: () => Promise<number[] | void>;
  /** Pull-to-refresh friendly wrapper (sets `refreshing`) */
  refresh: () => Promise<void>;
};

/**
 * Reusable hook to fetch favourites (cookie-auth).
 * Ensures cookie is set before each request and guards against
 * updates after unmount + duplicate in-flight calls.
 */
export function useFavourites({ autoLoad = true }: UseFavouritesOptions): UseFavouritesReturn {
  const { events, setFavourites } = useEventStore();
  const [isLoading, setIsLoading] = useState<boolean>(!!autoLoad);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const { authCookie } = useAuthStore();

  const aliveRef = useRef(true);
  const inFlightRef = useRef<Promise<any> | null>(null);

  useEffect(() => {
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const ensureCookie = useCallback(async () => {
    // Setting again is harmless; server decides validity/expiry.
    await CookieManager.set('https://preview.more.com', {
      name: '.Auth.Cookie.preview',
      value: authCookie,
      domain: 'preview.more.com',
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }, [authCookie]);

  const fetchFavourites = useCallback(async () => {
    // De-dup concurrent calls
    if (inFlightRef.current) return inFlightRef.current;

    const run = (async () => {
      try {
        await ensureCookie();
        const res = await previewApi.get<number[]>('/_api/follow');
        if (aliveRef.current) {
          let favs: number[] = [];
          res.data.map((cmsNodeId: number) =>
            events.ids.find((id) => {
              if (events.byId[id]?.cmsNodeId === cmsNodeId) favs = [...favs, id];
            }),
          );
          setFavourites(favs);
          setError(null);
        }
        return res.data;
      } catch (e) {
        if (aliveRef.current) setError(e);
      } finally {
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = run;
    return run;
  }, [ensureCookie, events]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchFavourites();
    } finally {
      if (aliveRef.current) setRefreshing(false);
    }
  }, [fetchFavourites]);

  // initial load
  useEffect(() => {
    if (!autoLoad) return;
    (async () => {
      setIsLoading(true);
      try {
        await fetchFavourites();
      } finally {
        if (aliveRef.current) setIsLoading(false);
      }
    })();
  }, [autoLoad, fetchFavourites]);

  return { isLoading, refreshing, error, fetchFavourites, refresh };
}
