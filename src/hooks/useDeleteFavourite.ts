import { useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import { previewApi } from '../api/favourites';
import { useAuthStore, useEventStore } from '@store';

type useDeleteFavouriteReturn = {
  isLoading: boolean;
  error: unknown;
  deleteFavourite: (eventId: number) => Promise<number[] | void>;
};

/**
 * Reusable hook to add favourites (cookie-auth).
 * Ensures cookie is set before each request and guards against
 */
export function useDeleteFavourite(): useDeleteFavouriteReturn {
  const { events, favourites, setFavourites } = useEventStore();
  const [isLoading, setIsLoading] = useState<boolean>(true);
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

  const deleteFavourite = useCallback(
    async (eventId: number) => {
      // De-dup concurrent calls
      if (inFlightRef.current) return inFlightRef.current;

      const run = (async () => {
        try {
          await ensureCookie();
          const event = events.byId[eventId];
          const cmsNodeId = event?.cmsNodeId;
          if (!cmsNodeId) throw new Error('Event not found');
          const res = await previewApi.delete<number[]>(`/_api/follow/${cmsNodeId}`);
          if (aliveRef.current) {
            setError(null);
          }
          return res.data;
        } catch (e) {
          if (aliveRef.current) {
            setError(e);
            setIsLoading(false);
          }
        } finally {
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = run;
      return run;
    },
    [ensureCookie, events],
  );

  return { isLoading, error, deleteFavourite };
}
