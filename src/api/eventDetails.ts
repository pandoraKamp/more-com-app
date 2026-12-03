import Config from 'react-native-config';

import httpClient from './httpClient';
import type { EventCode, EventContent, EventDate, EventMediaItem, EventOrganizer } from '../types/eventDetails';

const BASE = Config.MINI_SITE_URL;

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

/** Resolves an event's URL slug (e.g. /tickets/theater/<slug>/) to its event group code. */
export const fetchEventCode = async (eventUrl: string): Promise<EventCode> => {
  const response = await httpClient.get(`${BASE}/_api/playdetails/getcode`, {
    params: { url: eventUrl },
  });
  return response.data;
};
