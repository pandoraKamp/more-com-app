// src/favourites/useHeartToggle.ts
import { useCallback, useEffect, useRef } from 'react';
import { useAuthStore, useEventStore } from '@store';
import { useFavourites } from './useFavourites';
import { useAddFavourite } from './useAddFavourite';
import { useDeleteFavourite } from './useDeleteFavourite';
import { optimisticAdd, optimisticRemove, rollback } from '../helpers/favourites';
import { logEvent } from '../helpers/analyticsHelper';

type Options = {
  /** Called when user is not authenticated (open modal, sheet, etc.) */
  onAuthRequired?: () => void;
  /** Called when an error occurs during favourite toggle */
  onError?: () => void;
};

export function useHeartToggle({ onAuthRequired, onError }: Options = {}) {
  const { favourites } = useEventStore();
  const { isAuthenticated } = useAuthStore();
  const { addFavourite, isLoading: addLoading, error: addError } = useAddFavourite();
  const { deleteFavourite, isLoading: deleteLoading, error: deleteError } = useDeleteFavourite();
  const { fetchFavourites } = useFavourites({ autoLoad: false });

  const isError = addError || deleteError;

  // Trigger onError callback when error occurs
  useEffect(() => {
    if (isError) {
      onError?.();
    }
  }, [isError, onError]);

  // guard rapid double-taps per ID
  const inFlightByIdRef = useRef<Record<number, Promise<unknown> | null>>({});

  const onHeartPress = useCallback(
    async (eventId: number) => {
      if (!isAuthenticated) {
        onAuthRequired?.();
        return;
      }

      if (inFlightByIdRef.current[eventId]) return inFlightByIdRef.current[eventId]!;

      const run = (async () => {
        // Get fresh state from store at execution time to avoid stale closures
        const { favourites: currentFavourites } = useEventStore.getState();

        // Normalize eventId and favourites to handle mixed string/number types
        const normalizedEventId = typeof eventId === 'string' ? parseInt(eventId, 10) : eventId;
        const normalizedFavIds = currentFavourites.ids.map((id) => (typeof id === 'string' ? parseInt(id, 10) : id));
        const isFaved = normalizedFavIds.includes(normalizedEventId);

        const prev = isFaved ? optimisticRemove(eventId) : optimisticAdd(eventId);
        try {
          if (isFaved) {
            await deleteFavourite(eventId);
          } else {
            await addFavourite(eventId);
          }
          // await fetchFavourites({ force: true }); // reconcile w/ server
        } catch (error) {
          console.log('useHeartToggle caught error:', error);
          // Roll back the optimistic update on error
          rollback(prev);
          // Trigger the error callback immediately
          onError?.();
        } finally {
          inFlightByIdRef.current[eventId] = null;
          if (!isFaved) {
            logEvent('add_to_favorites', {
              event_id: eventId,
            });
          }
        }
      })();

      inFlightByIdRef.current[eventId] = run;
      return run;
    },
    [isAuthenticated, addFavourite, deleteFavourite, fetchFavourites, onAuthRequired, onError],
  );

  const isLoading = addLoading || deleteLoading;
  return { onHeartPress, isError, isLoading };
}
