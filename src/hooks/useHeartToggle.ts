// src/favourites/useHeartToggle.ts
import { useAuthStore, useEventStore } from '@store';
import { logEvent } from '../helpers/analyticsHelper';
import { useMutation } from '@tanstack/react-query';
import { addFavourite, deleteFavourite, getFavourites } from '@api';
import { mapFavourites } from '../mappings/getFavourites';
import { optimisticAdd, optimisticRemove } from '../helpers/favourites';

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
    isLoading: addLoading,
  } = useMutation({
    mutationFn: addFavourite,
    onSuccess: (_data, eventId) => {
      // Update UI only after successful API call
      optimisticAdd(eventId);
    },
    onError: () => {
      // Trigger error callback when add fails
      onError?.();
    },
  });
  const {
    mutate: deleteFavouriteEvent,
    isError: deleteError,
    isLoading: deleteLoading,
  } = useMutation({
    mutationFn: deleteFavourite,
    onSuccess: (_data, eventId) => {
      // Update UI only after successful API call
      optimisticRemove(eventId);
    },
    onError: () => {
      // Trigger error callback when delete fails
      onError?.();
    },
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
      deleteFavouriteEvent(eventId);
    } else {
      addFavouriteEvent(eventId);
      logEvent('add_to_favorites', {
        event_id: eventId,
      });
    }
  };

  const isLoading = addLoading || deleteLoading;
  return { onHeartPress, isError, isLoading };
}
