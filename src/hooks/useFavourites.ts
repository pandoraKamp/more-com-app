import { useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import { previewApi } from '../api/favourites';
import { useAuthStore, useEventStore } from '@store';

type UseFavouritesOptions = { autoLoad?: boolean };
type FetchOpts = { force?: boolean };

export function useFavourites({ autoLoad = true }: UseFavouritesOptions) {
  const { events, setFavourites } = useEventStore();
  const { authCookie } = useAuthStore();

  const [isLoading, setIsLoading] = useState<boolean>(!!autoLoad);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const aliveRef = useRef(true);
  const inFlightRef = useRef<Promise<any> | null>(null);

  useEffect(
    () => () => {
      aliveRef.current = false;
    },
    [],
  );

  const ensureCookie = useCallback(async () => {
    if (!authCookie) return; // no-op if you don't have one yet
    await CookieManager.set('https://www.more.com', {
      name: '.Auth.Cookie',
      value: authCookie,
      domain: 'more.com',
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }, [authCookie]);

  const fetchFavourites = useCallback(
    async ({ force = false }: FetchOpts = {}) => {
      if (inFlightRef.current && !force) return inFlightRef.current;

      const run = (async () => {
        try {
          await ensureCookie();
          const res = await previewApi.get<number[]>('/_api/follow');

          if (aliveRef.current) {
            // map cmsNodeIds -> your event entities
            const finalEvents = { byId: {} as any, ids: [] as number[] };
            res.data.forEach((cmsNodeId) => {
              const eventId = events.ids.find((id) => events.byId[id]?.cmsNodeId === cmsNodeId);
              if (eventId != null) {
                finalEvents.byId[eventId] = events.byId[eventId];
                finalEvents.ids.push(eventId);
              }
            });
            setFavourites(finalEvents);
            setError(null);
          }
          return res.data;
        } catch (e) {
          // if (aliveRef.current) setError(e);
          console.log(e)
        } finally {
          // only clear if *this* run is the current one
          if (inFlightRef.current === run) inFlightRef.current = null;
        }
      })();

      inFlightRef.current = run;
      return run;
    },
    [ensureCookie, events, setFavourites],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchFavourites({ force: true });
    } finally {
      if (aliveRef.current) setRefreshing(false);
    }
  }, [fetchFavourites]);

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
