import { useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import httpClient from '../api/httpClient';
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
  const { events } = useEventStore();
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
    if (!authCookie) return;
    // Setting again is harmless; server decides validity/expiry.
    await CookieManager.set('https://www.more.com', {
      name: '.Auth.Cookie',
      value: authCookie,
      domain: '.more.com',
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

          // Pass auth cookie in headers for better Android compatibility
          const headers = authCookie ? { Cookie: `.Auth.Cookie=${authCookie}` } : {};
          const res = await httpClient.delete<number[]>(`https://www.more.com/_api/follow/${cmsNodeId}`, { headers });
          if (aliveRef.current) {
            setError(null);
          }
          return res.data;
        } catch (e) {
          const error = e as any;
          console.error('Delete Favourite Error:', {
            message: error?.message || 'Unknown error',
            code: error?.code || 'No code',
            status: error?.response?.status || 'No status',
            statusText: error?.response?.statusText || 'No status text',
            responseData: error?.response?.data ? JSON.stringify(error.response.data) : 'No response data',
            url: error?.config?.url || 'No URL',
            method: error?.config?.method || 'No method',
          });
          console.error('Full error object:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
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
    [ensureCookie, events, authCookie],
  );

  return { isLoading, error, deleteFavourite };
}
