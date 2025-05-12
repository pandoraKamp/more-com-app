import { useMemo } from 'react';
import dayjs, { Dayjs } from 'dayjs';
import { Entity, EventEntity } from '../types/events';

type UseFilteredEventsParams = {
  events: Entity<EventEntity>;
  categoryId: number;
  isAllEvents: boolean;
  selectedSubCategoryIds: number[];
  range: { startDate: Dayjs; endDate: Dayjs };
};

export function useFilteredEvents({
  events,
  categoryId,
  isAllEvents,
  selectedSubCategoryIds,
  range,
}: UseFilteredEventsParams): string[] {
  return useMemo(() => {
    return events.ids.filter((id) => {
      const event = events.byId[id];
      if (!event) return false;

      // 1. Filter by date range
      if (range?.startDate || range.endDate) {
        const dates = event.dates || [];
        const start = range.startDate;
        const end = range.endDate ? range.endDate : start;

        const matches = dates.some(
          (date: Dayjs) =>
            date.isSame(start, 'day') ||
            date.isSame(end, 'day') ||
            (date.isAfter(start, 'day') && date.isBefore(end, 'day')),
        );

        if (!matches) return false;
      }

      // 2. Filter by category
      if (!isAllEvents && event.categoryId !== categoryId) return false;

      // 3. Filter by subcategories
      if (selectedSubCategoryIds.length > 0) {
        const eventSubIds = event.subCategoryIds || [];
        const hasMatch = selectedSubCategoryIds.some((sid) => eventSubIds.includes(sid));
        if (!hasMatch) return false;
      }

      return true;
    });
  }, [events, categoryId, isAllEvents, selectedSubCategoryIds, range]);
}
