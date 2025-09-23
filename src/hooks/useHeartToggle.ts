// src/favourites/useHeartToggle.ts
import { useCallback, useRef } from 'react';
import { useAuthStore, useEventStore } from '@store';
import { useFavourites } from './useFavourites';
import { useAddFavourite } from './useAddFavourite';
import { useDeleteFavourite } from './useDeleteFavourite';
import { optimisticAdd, optimisticRemove, rollback } from '../helpers/favourites';

type Options = {
  /** Called when user is not authenticated (open modal, sheet, etc.) */
  onAuthRequired?: () => void;
};

export function useHeartToggle({ onAuthRequired }: Options = {}) {
  const { favourites } = useEventStore();
  const { isAuthenticated } = useAuthStore();
  const { addFavourite } = useAddFavourite();
  const { deleteFavourite } = useDeleteFavourite();
  const { fetchFavourites } = useFavourites({ autoLoad: false });

  // guard rapid double-taps per ID
  const inFlightByIdRef = useRef<Record<number, Promise<unknown> | null>>({});

  const onHeartPress = useCallback(
    async (eventId: number) => {
      if (!isAuthenticated) {
        onAuthRequired?.();
        return;
      }

      if (inFlightByIdRef.current[eventId]) return inFlightByIdRef.current[eventId]!;

      const isFaved = favourites.ids?.includes(eventId);

      const run = (async () => {
        const prev = isFaved ? optimisticRemove(eventId) : optimisticAdd(eventId);
        try {
          if (isFaved) {
            await deleteFavourite(eventId);
          } else {
            await addFavourite(eventId);
          }
          // await fetchFavourites({ force: true }); // reconcile w/ server
        } finally {
          inFlightByIdRef.current[eventId] = null;
        }
      })();

      inFlightByIdRef.current[eventId] = run;
      return run;
    },
    [isAuthenticated, favourites.ids, addFavourite, deleteFavourite, fetchFavourites, onAuthRequired],
  );

  return { onHeartPress };
}
