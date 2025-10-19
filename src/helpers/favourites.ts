import { useEventStore } from '@store';

export function optimisticAdd(eventId: number) {
  const { events, favourites, setFavourites } = useEventStore.getState();

  // Ensure we're comparing numbers to numbers (handle mixed string/number types)
  const normalizedEventId = typeof eventId === 'string' ? parseInt(eventId, 10) : eventId;
  const normalizedIds = favourites.ids.map((id) => (typeof id === 'string' ? parseInt(id, 10) : id));

  if (normalizedIds.includes(normalizedEventId)) return favourites; // no-op

  const next = {
    byId: { ...favourites.byId, [normalizedEventId]: events.byId[normalizedEventId] },
    ids: [normalizedEventId, ...normalizedIds],
  };
  setFavourites(next);
  return favourites;
}

export function optimisticRemove(eventId: number) {
  const { favourites, setFavourites } = useEventStore.getState();

  // Ensure we're comparing numbers to numbers (handle mixed string/number types)
  const normalizedEventId = typeof eventId === 'string' ? parseInt(eventId, 10) : eventId;
  const normalizedIds = favourites.ids.map((id) => (typeof id === 'string' ? parseInt(id, 10) : id));

  if (!normalizedIds.includes(normalizedEventId)) return favourites; // no-op

  const next = {
    byId: { ...favourites.byId },
    ids: normalizedIds.filter((id) => id !== normalizedEventId),
  };
  delete next.byId[normalizedEventId];
  setFavourites(next);
  return favourites;
}

export function rollback(previousState: any) {
  const { setFavourites } = useEventStore.getState();
  setFavourites(previousState);
}
