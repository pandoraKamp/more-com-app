// src/favourites/useHeartToggle.ts
import { useCallback, useEffect, useRef } from 'react';
import { useAuthStore, useEventStore } from '@store';
import { useFavourites } from './useFavourites';
import { useAddFavourite } from './useAddFavourite';
import { useDeleteFavourite } from './useDeleteFavourite';
import { optimisticAdd, optimisticRemove, rollback } from '../helpers/favourites';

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

      const isFaved = favourites.ids?.includes(eventId) ?? false;

      const run = (async () => {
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
        }
      })();

      inFlightByIdRef.current[eventId] = run;
      return run;
    },
    [isAuthenticated, favourites.ids, addFavourite, deleteFavourite, fetchFavourites, onAuthRequired],
  );

  const isLoading = addLoading || deleteLoading;
  return { onHeartPress, isError, isLoading };
}
