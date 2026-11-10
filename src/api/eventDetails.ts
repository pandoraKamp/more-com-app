import Config from 'react-native-config';

import httpClient from './httpClient';

const BASE = Config.MINI_SITE_URL;

export interface EventContent {
  banner: {
    playImage: string;
    alternateImage: string;
    facebookImage: string;
    metaSEO: string;
    visible: boolean;
    extraCssClass: string;
    extraCssTo: string;
  };
  header: {
    playTitle: string;
    category: string;
    playDate: string;
    playVenue: string;
    venueAddress: string;
    venueCity: string;
    venueMap: string;
    multipleVenues: boolean;
  };
  body: {
    description: string;
    descriptionVisible: boolean;
    additionalText: string;
    additionalTextVisible: boolean;
    originalContentExists: boolean;
    contentAutoTranslated: boolean;
  };
  cast: {
    contentText: string;
    contentTabText: string;
    containerVisible: boolean;
    contentVisible: boolean;
    contentTabVisible: boolean;
    visible: boolean;
  };
  fromPrice: {
    isVisible: boolean;
    startingPrice: string;
  };
  cancellationPolicy: {
    allowCancel: number;
    allowUpdate: number;
    cancellationsAllowed: boolean;
    reIssueAllowed: boolean;
  };
  organizers: {
    isVisible: boolean;
    producers: any[];
  };
  ticketsButtonText: string;
  isStreaming: boolean;
  playTitle2Text: string;
  documentType: string;
  nodeAliasPath: string;
}

export interface EventDate {
  eventId: string;
  eventCode: string;
  /** Separate date string if the API returns date and time separately. */
  date?: string;
  /** Separate time string if the API returns date and time separately. */
  time?: string;
  /** Combined ISO datetime returned by the backend (e.g. "2025-12-22T20:00:00"). */
  eventDate?: string;
  /** UUID/GUID used by the ticketing API (_api/events/{guid}). */
  eventEntityId?: string;
  venueId: string;
  venueName: string;
  venueCity: string;
  soldOut: boolean;
  hasParking: boolean;
  hasSeats: boolean;
  duration: number;
  intermission: number;
  accessibility: number;
  accessInfo: string;
  venueMapUrl: string;
  isStreaming: boolean;
  producerId: string;
  producerName: string;
  cancellationPolicy: number;
  allowCancel: boolean;
  allowUpdate: boolean;
  /** API typo preserved — false means Teller returns seats directly at section=0 (no map image). */
  hasNumberedSeats?: boolean;
  hasTwoLevelFoolrplan?: boolean;
  isBookingInactive?: boolean;
  showAvailability?: boolean;
  availabilityPercentage?: number;
  lowestPrice?: number;
}

export interface EventMediaItem {
  src: string;
  title: string;
  type: string;
}

export interface EventOrganizer {
  name: string;
  friendlyName: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string;
  email: string;
  fiscalCode: string;
}

export const fetchEventContent = async (eventGroupCode: string): Promise<EventContent> => {
  const response = await httpClient.post(`${BASE}/_api/playdetails/getvalue`, { eventCode: eventGroupCode });
  return response.data;
};

export const fetchEventDates = async (eventGroupCode: string): Promise<EventDate[]> => {
  const response = await httpClient.get(`${BASE}/_api/playdetails/getevents`, {
    params: { eventGroupCode },
  });
  return response.data;
};

export const fetchEventMedia = async (nodeAliasPath: string): Promise<EventMediaItem[]> => {
  const response = await httpClient.post(`${BASE}/_api/events/media`, {
    nodealiaspath: encodeURIComponent(nodeAliasPath),
  });
  return response.data;
};

export const fetchEventProducers = async (eventGroupCode: string): Promise<EventOrganizer[]> => {
  const response = await httpClient.post(`${BASE}/_api/playdetails/getProducers`, {
    eventGroupCode,
    producerId: null,
  });
  return response.data;
};
