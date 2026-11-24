import { useEventStore } from '@store';

// Same category the home screen uses for its "Cinema" section
const CINEMA_CATEGORY_ID = 'cinema';

/**
 * Whether the selected event group is a cinema event, from the already-loaded events list.
 * Known before the content request finishes (unlike `isMovie`), so it can pick the skeleton.
 */
export const useIsCinemaEvent = () => {
  const code = useEventStore((state) => state.selectedEventGroupCode);
  const events = useEventStore((state) => state.events);

  console.log({code});
  if (!code) return false;
  const id = events.ids.find((eventId: string | number) => events.byId[eventId as number]?.code === code);
  console.log({id}, events.byId[id as number]?.categoryId);
  return id != null && events.byId[id as number]?.categoryId === CINEMA_CATEGORY_ID;
};
