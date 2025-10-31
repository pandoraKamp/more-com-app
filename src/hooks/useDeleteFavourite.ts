import { useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import httpClient from '../api/httpClient';
import { useAuthStore, useEventStore } from '@store';
import Config from 'react-native-config';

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
  const { events } = useEventStore();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<unknown>(false);
  const { authCookie } = useAuthStore();

  const aliveRef = useRef(true);
  const inFlightRef = useRef<Promise<any> | null>(null);

  useEffect(() => {
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const ensureCookie = useCallback(async () => {
    if (!authCookie) return;
    // Setting again is harmless; server decides validity/expiry.
    await CookieManager.set(Config.BASE_URL_HOME, {
      name: Config.AUTH_COOKIE,
      value: authCookie,
      domain: Config.COOKIE_DOMAIN,
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }, [authCookie]);

  const deleteFavourite = useCallback(
    async (eventId: number) => {
      // De-dup concurrent calls
      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      const run = async () => {
        setIsLoading(true);
        try {
          await ensureCookie();
          const event = events.byId[eventId];
          const cmsNodeId = event?.cmsNodeId;
          if (!cmsNodeId) throw new Error('Event not found');

          // Pass auth cookie in headers for better Android compatibility
          const headers = authCookie ? { Cookie: `${Config.AUTH_COOKIE}=${authCookie}` } : {};
          const res = await httpClient.delete<number[]>(`${Config.BASE_URL_HOME}/_api/follow/${cmsNodeId}`, { headers });
          if (aliveRef.current) {
            setError(false);
          }
          return res.data;
        } catch (e) {
          if (aliveRef.current) {
            setError(e);
          }
          throw e; // Re-throw so useHeartToggle can handle rollback
        } finally {
          if (aliveRef.current) {
            setIsLoading(false);
          }
          inFlightRef.current = null;
        }
      };

      const promise = run();
      inFlightRef.current = promise;
      return promise;
    },
    [ensureCookie, events, authCookie],
  );

  return { isLoading, error, deleteFavourite };
}
