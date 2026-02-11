// src/favourites/useHeartToggle.ts
import { useAuthStore, useEventStore } from '@store';
import { logEvent } from '../helpers/analyticsHelper';
import { useMutation } from '@tanstack/react-query';
import { addFavourite, deleteFavourite, getFavourites } from '@api';
import { mapFavourites } from '../mappings/getFavourites';
import { optimisticAdd, optimisticRemove, rollback } from '../helpers/favourites';

type Options = {
  /** Called when user is not authenticated (open modal, sheet, etc.) */
  onAuthRequired?: () => void;
  /** Called when an error occurs during favourite toggle */
  onError?: () => void;
};

export function useHeartToggle({ onAuthRequired, onError }: Options = {}) {
  const { setFavourites } = useEventStore();
  const { isAuthenticated } = useAuthStore();
  const { mutate: fetchFavourites } = useMutation({
    mutationFn: getFavourites,
    onSuccess: (favourites: number[]) => {
      const normalized = mapFavourites(favourites);
      setFavourites(normalized);
    },
  });
  const {
    mutate: addFavouriteEvent,
    isError: addError,
    isPending: addLoading,
  } = useMutation({
    mutationFn: addFavourite,
  });
  const {
    mutate: deleteFavouriteEvent,
    isError: deleteError,
    isPending: deleteLoading,
  } = useMutation({
    mutationFn: deleteFavourite,
  });
  const isError = addError || deleteError;

  const onHeartPress = (eventId: number) => {
    if (!isAuthenticated) {
      onAuthRequired?.();
      return;
    }

    const { favourites: currentFavourites } = useEventStore.getState();
    const normalizedEventId = typeof eventId === 'string' ? parseInt(eventId, 10) : eventId;
    const normalizedFavIds = currentFavourites.ids.map((id) => (typeof id === 'string' ? parseInt(id, 10) : id));
    const isFaved = normalizedFavIds.includes(normalizedEventId);

    if (isFaved) {
      // Optimistically remove immediately
      const previousState = optimisticRemove(eventId);
      deleteFavouriteEvent(eventId, {
        onError: () => {
          // Rollback on error
          rollback(previousState);
          onError?.();
        },
      });
    } else {
      // Optimistically add immediately
      const previousState = optimisticAdd(eventId);
      addFavouriteEvent(eventId, {
        onError: () => {
          // Rollback on error
          rollback(previousState);
          onError?.();
        },
      });
      logEvent('add_to_favorites', {
        event_id: eventId,
      });
    }
  };

  const isPending = addLoading || deleteLoading;
  return { onHeartPress, isError, isPending };
}
