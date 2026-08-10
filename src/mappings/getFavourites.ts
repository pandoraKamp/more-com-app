import { useEventStore } from '@store';

export const mapFavourites = (res: any) => {
  // Assuming the API returns an array of favourite event IDs
  // Check if response data exists and is an array
  const events = useEventStore.getState().events;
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
      }
    });
  }

  return finalEvents;
};
