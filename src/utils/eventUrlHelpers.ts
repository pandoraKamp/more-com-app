/** Path of a URL with origin, query and hash stripped, e.g. /gr-el/tickets/theater/<slug>/. */
export const getUrlPath = (url?: string | null): string | null =>
  url ? url.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]+/i, '').replace(/[?#].*$/, '') || null : null;

/** Path as /_api/playdetails/getcode expects it: no locale prefix (/tickets/theater/<slug>/). */
export const stripLocale = (path: string): string => path.replace(/^\/[a-z]{2}-[a-z]{2}(?=\/)/i, '');

/** Event page path from the EventDetails deeplink params (see navigation/linking.js). */
export const getDeeplinkEventPath = (category?: string, eventGroupId?: string): string | null =>
  eventGroupId && category !== 'order-details'
    ? `/tickets/${category ? `${category}/` : ''}${eventGroupId.replace(/^\/|\/$/g, '')}/`
    : null;
