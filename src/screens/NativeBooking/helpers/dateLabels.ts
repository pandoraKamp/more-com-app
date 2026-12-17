import dayjs from 'dayjs';

import type { MappedEventDate } from '../../../types/eventDetails';

/**
 * Custom texts (customDate / customTime, e.g. "Κάθε Σάββατο" / "Προσεχώς") replace the formatted
 * date/time, like formatEventDateTime does for orders. Date boxes keep the real calendar date so
 * lists still read chronologically; only these text labels change.
 */

/** "Κάθε Σάββατο, 20:30" / "Προσεχώς" / "20:30": the time line of a date row (no formatted date). */
export const formatDateRowTime = (date: Pick<MappedEventDate, 'time' | 'customDate' | 'customTime'>): string =>
  [date.customDate, date.customTime || date.time].filter(Boolean).join(', ');

/** "Κάθε Σάββατο, Προσεχώς" / "13 Dec 2026, 20:30": full date + time, e.g. for booking headers. */
export const formatDateTimeLabel = (
  date: Pick<MappedEventDate, 'date' | 'time' | 'customDate' | 'customTime'>,
  language: string,
  dateFormat: string,
): string => {
  const datePart = date.customDate || (date.date ? dayjs(date.date).locale(language).format(dateFormat) : '');
  return [datePart, date.customTime || date.time].filter(Boolean).join(', ');
};
