import { useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import httpClient from '../api/httpClient';
import { useAuthStore, useEventStore } from '@store';
import Config from 'react-native-config';

export function useFavourites() {
  const { setFavourites, isFavouritesLoading: isLoading, setIsFavouritesLoading: setIsLoading } = useEventStore();

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const fetchFavourites = async (cookie: string) => {
    try {
      // Get fresh state from store
      if (!cookie) {
        console.warn('⚠️ [Favourites] No auth cookie available, skipping fetch');
        return;
      }

      // Set cookie in native manager
      await CookieManager.set(Config.BASE_URL_HOME_API, {
        name: Config.AUTH_COOKIE,
        value: cookie,
        domain: Config.COOKIE_DOMAIN,
        path: '/',
        secure: true,
        httpOnly: true,
      });

      // Pass auth cookie in headers for better Android compatibility
      const headers = { Cookie: `${Config.AUTH_COOKIE}=${cookie}` };
      const res = await httpClient.get<number[]>(`${Config.BASE_URL_HOME_API}/_api/follow`, { headers });

      // Get the latest events from the store at the time of fetching
      const events = useEventStore.getState().events;
      const currentFavourites = useEventStore.getState().favourites;

      const finalEvents = { byId: {} as any, ids: [] as number[] };
      const seenEventIds = new Set<number>();

      // Check if response data exists and is an array
      if (res?.data && Array.isArray(res.data)) {
        res.data.forEach((cmsNodeId) => {
          const eventId = events.ids.find((id: number) => events.byId[id]?.cmsNodeId === cmsNodeId);
          if (eventId != null) {
            // Ensure eventId is always a number (normalize string IDs to numbers)
            const normalizedEventId = typeof eventId === 'string' ? parseInt(eventId, 10) : eventId;
            if (!seenEventIds.has(normalizedEventId)) {
              seenEventIds.add(normalizedEventId);
              finalEvents.byId[normalizedEventId] = events.byId[eventId];
              finalEvents.ids.push(normalizedEventId);
            }
          } else {
            // Event not found in current events (maybe different country)
            // Check if we have it in existing favourites and preserve it
            const existingFavId = currentFavourites.ids.find(
              (id: number) => (currentFavourites.byId as any)[id]?.cmsNodeId === cmsNodeId,
            );
            if (existingFavId != null) {
              const normalizedFavId = typeof existingFavId === 'string' ? parseInt(existingFavId, 10) : existingFavId;
              if (!seenEventIds.has(normalizedFavId)) {
                seenEventIds.add(normalizedFavId);
                finalEvents.byId[normalizedFavId] = (currentFavourites.byId as any)[existingFavId];
                finalEvents.ids.push(normalizedFavId);
              }
            }
          }
        });
      } else {
        console.warn('Favourites API returned invalid data:', res?.data);
        setError(true);
        return;
      }

      setFavourites(finalEvents);
      setError(null);
      setIsLoading(false);
      console.log('✅ [Favourites] Successfully fetched favourites:', finalEvents.ids.length);
      return res.data;
    } catch (e) {
      const error = e as any;
      console.error('Fetch Favourites Error:', {
        message: error?.message || 'Unknown error',
        code: error?.code || 'No code',
        status: error?.response?.status || 'No status',
        statusText: error?.response?.statusText || 'No status text',
        responseData: error?.response?.data ? JSON.stringify(error.response.data) : 'No response data',
        url: error?.config?.url || 'No URL',
        method: error?.config?.method || 'No method',
      });
      console.error('Full error object:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
      setError(e);
      setIsLoading(false);
    }
  };

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const { authCookie } = useAuthStore.getState();
      if (authCookie) {
        await fetchFavourites(authCookie);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  return { isLoading, refreshing, error, fetchFavourites, refresh, setIsLoading };
}
