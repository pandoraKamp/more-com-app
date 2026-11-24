import { useMemo } from 'react';
import Toast from 'react-native-toast-message';

import { useEventStore } from '@store';
import { useHeartToggle } from '../../../hooks/useHeartToggle';

import { HomeToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

/**
 * Favourite state for the event currently open in EventDetails.
 *
 * Favourites are keyed by the event id from the events list, so the selected
 * event group code is resolved to that id. `eventId` is null when the event isn't
 * in the loaded list (e.g. opened from a deep link) — it can't be favourited then.
 */
export const useEventFavourite = ({ onAuthRequired }: { onAuthRequired: () => void }) => {
  const selectedEventGroupCode = useEventStore((state) => state.selectedEventGroupCode);
  const events = useEventStore((state) => state.events);
  const favouriteIds = useEventStore((state) => state.favourites.ids);

  const eventId = useMemo(() => {
    if (!selectedEventGroupCode) return null;
    return events.ids.find((id: number) => events.byId[id]?.code === selectedEventGroupCode) ?? null;
  }, [events, selectedEventGroupCode]);

  const isFavorite = eventId != null && favouriteIds.some((id) => Number(id) === Number(eventId));

  const { onHeartPress, isPending } = useHeartToggle({
    onAuthRequired,
    onError: () => Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]),
  });

  const toggleFavorite = () => {
    if (eventId != null) onHeartPress(eventId);
  };

  return { eventId, isFavorite, isPending, toggleFavorite };
};
