import Config from 'react-native-config';

/**
 * Returns true for any URL that should open the native ReservationScreen.
 * Excludes handle-service-fee URLs — those are payment completion redirects
 * that must remain in the WebView.
 */
export const isReservationUrl = (url: string): boolean => url.includes('/reservation/');

/**
 * Extracts the requestKey query param from a reservation URL.
 * Returns null if the param is not present.
 */
export const extractReservationId = (url: string): string | null => {
  const match = url.match(/\/reservation\/([a-f0-9-]{36})/i);
  return match ? match[1] : null;
};

/**
 * Season-ticket renewal page for one date (the "Renew" button / renew-mode date rows):
 * `{BASE_URL_HOME_API}/find-reservation/{eventGuid}`, where eventGuid is the date's eventEntityId.
 */
export const getFindReservationUrl = (eventGuid: string): string =>
  `${Config.BASE_URL_HOME_API}/find-reservation/${eventGuid}`;
