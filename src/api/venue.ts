import Config from 'react-native-config';

import httpClient from './httpClient';

const BASE = Config.BASE_URL_HOME_API;

export interface VenueResponse {
  id: number;
  code: string;
  name: string;
  city: string;
  area: string;
  address: string;
  phones: string;
  email: string | null;
  latitude: string | null;
  longitude: string | null;
  mapUrl: string | null;
  supportsSeatSelection: boolean;
  /** HTML from the CMS, often pasted from Word (conditional comments, mso-* styles). */
  description: string | null;
  info: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
}

export const fetchVenueDetails = async (venueCode: string, country: string, lang: string): Promise<VenueResponse> => {
  const response = await httpClient.get(`${BASE}/_api/venues/${venueCode}`, { params: { country, lang } });
  return response.data;
};

/** One date at the venue (any event group). Leaner than the event's EventDate. */
export interface VenueEventResponse {
  /** Event GUID, as the ticketing API (_api/events/{guid}) expects it */
  id: string;
  playTitle: string;
  /** Stage/hall name, e.g. "gazarte - origin stage" */
  venueName: string;
  venueLocation: string;
  /** ISO datetime, e.g. "2026-12-13T20:30:00" */
  eventDate: string;
  customEventDate: string;
  customEventTime: string;
  isBookingActive: boolean;
  isSoldout: boolean;
  hasOffer: boolean;
  hasNumberedSeats: boolean;
  lowestPrice: number | null;
  currencyCode: string;
  showAvailability: boolean;
  /** e.g. "almost-soldout" */
  availabilityClass: string | null;
}

/** Upcoming dates at the venue. 204 (no dates) comes back as an empty body, so anything that isn't a list is []. */
export const fetchVenueEvents = async (
  venueCode: string,
  country: string,
  lang: string,
): Promise<VenueEventResponse[]> => {
  const response = await httpClient.get(`${BASE}/_api/venues/${venueCode}/events`, { params: { country, lang } });
  return Array.isArray(response.data) ? response.data : [];
};
