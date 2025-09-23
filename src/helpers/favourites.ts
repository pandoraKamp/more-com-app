import { useEventStore } from '@store';

export function optimisticAdd(eventId: number) {
  const { events, favourites, setFavourites } = useEventStore.getState();
  if (favourites.ids?.includes(eventId)) return favourites; // no-op
  const next = {
    byId: { ...favourites.byId, [eventId]: events.byId[eventId] },
    ids: [eventId, ...favourites.ids],
  };
  setFavourites(next);
  return favourites;
}

export function optimisticRemove(eventId: number) {
  const { favourites, setFavourites } = useEventStore.getState();
  if (!favourites.ids?.includes(eventId)) return favourites; // no-op
  const next = {
    byId: { ...favourites.byId },
    ids: favourites.ids.filter((id) => id !== eventId),
  };
  delete next.byId[eventId];
  setFavourites(next);
  return favourites;
}

export function rollback(previousState: any) {
  const { setFavourites } = useEventStore.getState();
  setFavourites(previousState);
}
