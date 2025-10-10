import { useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import httpClient from '../api/httpClient';
import { useAuthStore, useEventStore } from '@store';

type UseAddFavouriteReturn = {
  isLoading: boolean;
  error: unknown;
  addFavourite: (eventId: number) => Promise<number[] | void>;
};

export function useAddFavourite(): UseAddFavouriteReturn {
  const { events } = useEventStore();
  const { authCookie } = useAuthStore();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<unknown>(false);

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
    await CookieManager.set('https://www.more.com', {
      name: '.Auth.Cookie',
      value: authCookie,
      domain: '.more.com',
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

          // Pass auth cookie in headers for better Android compatibility
          const headers = authCookie ? { Cookie: `.Auth.Cookie=${authCookie}` } : {};
          const res = await httpClient.post<number[]>(`https://www.more.com/_api/follow/${cmsNodeId}`, {}, { headers });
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
          if (inFlightRef.current === run) inFlightRef.current = null;
        }
      })();

      inFlightRef.current = run;
      return run;
    },
    [ensureCookie, events, authCookie],
  );

  return { isLoading, error, addFavourite };
}
