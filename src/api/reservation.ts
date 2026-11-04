import Config from 'react-native-config';
import CookieManager from '@react-native-cookies/cookies';
import httpClient from './httpClient';
import { useAuthStore } from '../store/useAuthStore';
import { useReservationStore } from '../store/useReservationStore';
import type {
  ReservationResponse,
  FinalizePayload,
  FinalizeResponse,
  CountryCode,
  GsisCompany,
} from '../types/reservation';

const BASE = Config.BASE_URL_HOME_API;

/**
 * Fetches reservation data for the given reservation ID (UUID from the URL path).
 * Endpoint: GET /_api/reservations/{reservationId}
 */
export const getReservation = async (reservationId: string): Promise<ReservationResponse> => {
  const response = await httpClient.get<ReservationResponse>(
    `${BASE}/_api/reservations/${reservationId}`,
  );
  return response.data;
};

/**
 * Submits the completed reservation form and initiates payment.
 * On success returns a paymentUrl (or empty string for free orders).
 * On validation failure returns error codes and per-field metadata.
 * Endpoint: POST /_api/reservations/{reservationId}/finalize
 */
export const finalizeReservation = async (
  reservationId: string,
  payload: FinalizePayload,
): Promise<FinalizeResponse> => {
  const { authCookie } = useAuthStore.getState();

  if (authCookie) {
    await CookieManager.set(Config.BASE_URL_HOME_API, {
      name: Config.AUTH_COOKIE,
      value: authCookie,
      domain: Config.COOKIE_DOMAIN,
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }

  // Restore ActivatedCoupon captured at booking interception time (it may have been
  // cleared by the web page during checkout navigation before finalize is called).
  const { activatedCoupon } = useReservationStore.getState();
  if (activatedCoupon) {
    await CookieManager.set(Config.BASE_URL_HOME_API, {
      name: 'ActivatedCoupon',
      value: activatedCoupon,
      domain: Config.COOKIE_DOMAIN,
      path: '/',
      secure: true,
    });
  }

  const nativeCookies = await CookieManager.get(Config.BASE_URL_HOME_API);
  const webViewCookies = await CookieManager.get(Config.BASE_URL_HOME_API, true);
  const merged = { ...webViewCookies, ...nativeCookies };
  const cookieHeader = Object.entries(merged)
    .map(([name, cookie]) => `${name}=${cookie.value}`)
    .join('; ');

  const response = await httpClient.post<FinalizeResponse>(
    `${BASE}/_api/reservations/${reservationId}/finalize`,
    payload,
    { headers: { 'Content-Type': 'application/json', Cookie: cookieHeader }, withCredentials: true },
  );
  return response.data;
};

/**
 * Returns all supported country dial codes for the phone number picker.
 * Endpoint: GET /_api/country/all
 */
export const getCountryCodes = async (): Promise<CountryCode[]> => {
  const response = await httpClient.get<CountryCode[]>(`${BASE}/_api/country/all`);
  return response.data;
};

/**
 * Looks up a Greek company by VAT number via GSIS.
 * Endpoint: GET /_api/gsis/company/?vat={vat}
 */
export const getGsisCompany = async (vat: string): Promise<GsisCompany | null> => {
  const response = await httpClient.get<GsisCompany>(`${BASE}/_api/gsis/company/?vat=${vat}`);
  return response.data ?? null;
};


/**
 * Deletes reservation data for the given reservation ID (UUID from the URL path).
 * Endpoint: DELETE /_api/reservations/{reservationId}
 */
export const deleteReservation = async (reservationId: string): Promise<ReservationResponse> => {
  const response = await httpClient.delete(
    `${BASE}/_api/reservations/${reservationId}`,
  );
  return response.data;
};