import { useEventStore } from '@store';

export const mapFavourites = (res: any) => {
  // Assuming the API returns an array of favourite event IDs
  // Check if response data exists and is an array
  const events = useEventStore.getState().events;
  const currentFavourites = useEventStore.getState().favourites;
  const finalEvents: { byId: Record<number, any>; ids: number[] } = { byId: {}, ids: [] };
  const seenEventIds = new Set<number>();

  if (res && Array.isArray(res)) {
    res.forEach((cmsNodeId: number) => {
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
  }
  currentFavourites.ids.forEach((id: number) => {
    const normalizedId = typeof id === 'string' ? parseInt(id as any, 10) : id;
    if (!seenEventIds.has(normalizedId)) {
      seenEventIds.add(normalizedId);
      finalEvents.byId[normalizedId] = (currentFavourites.byId as any)[id];
      finalEvents.ids.push(normalizedId);
    }
  });

  return finalEvents;
};
