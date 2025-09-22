import { useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import { previewApi } from '../api/favourites';
import { useAuthStore, useEventStore } from '@store';

type UseAddFavouriteReturn = {
  isLoading: boolean;
  error: unknown;
  addFavourite: (eventId: number) => Promise<number[] | void>;
};

export function useAddFavourite(): UseAddFavouriteReturn {
  const { events, favourites, setFavourites } = useEventStore();
  const { authCookie } = useAuthStore();

  const [isLoading, setIsLoading] = useState(false);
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
    if (!authCookie) return;
    await CookieManager.set('https://preview.more.com', {
      name: '.Auth.Cookie.preview',
      value: authCookie,
      domain: 'preview.more.com',
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }, [authCookie]);

  const addFavourite = useCallback(
    async (eventId: number) => {
      if (inFlightRef.current) return inFlightRef.current;

      const run = (async () => {
        setIsLoading(true);
        try {
          await ensureCookie();
          const event = events.byId[eventId];
          const cmsNodeId = event?.cmsNodeId;
          if (!cmsNodeId) throw new Error('Event not found');

          const res = await previewApi.post<number[]>(`/_api/follow/${cmsNodeId}`);
          if (aliveRef.current) {
            setError(null);
          }
          return res.data;
        } catch (e) {
          if (aliveRef.current) setError(e);
        } finally {
          if (aliveRef.current) setIsLoading(false);
          if (inFlightRef.current === run) inFlightRef.current = null;
        }
      })();

      inFlightRef.current = run;
      return run;
    },
    [ensureCookie, events],
  );

  return { isLoading, error, addFavourite };
}
