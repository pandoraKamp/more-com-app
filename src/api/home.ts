import Config from 'react-native-config';

import { useUserStore } from '@store';
import httpClient from './httpClient';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';

import { EventGroupResponse, HomeEventEntity, SearchTileResponse } from '../types/events';

export const fetchHomeEvents = async () => {
  const language = useUserStore.getState().selectedLanguage?.code || 'en';
  const country = useUserStore.getState().selectedCountry || 'GR';

  try {
    const response = await httpClient.get<HomeEventEntity>(`${Config.BASE_URL_HOME_API}/_api/home/events`, {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_home_events_failed', formatApiErrorParams(error));
    throw error;
  }
};

export const fetchCarouselEvents = async () => {
  const language = useUserStore.getState().selectedLanguage?.code || 'en';
  const country = useUserStore.getState().selectedCountry || 'GR';

  try {
    const response = await httpClient.get<HomeEventEntity>(`${Config.BASE_URL_HOME_API}/_api/home/carousel-eventgroups`, {
      params: {
        country: country,
        language: language,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_carousel_events_failed', formatApiErrorParams(error));
    throw error;
  }
};

export const fetchEventGroups = async () => {
  const language = useUserStore.getState().selectedLanguage?.code || 'en';
  const country = useUserStore.getState().selectedCountry || 'GR';

  try {
    const response = await httpClient.get<EventGroupResponse>(`${Config.BASE_URL_HOME_API}/_api/events/eventgroups`, {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_event_groups_failed', formatApiErrorParams(error));
    throw error;
  }
};

export const fetchEventSettings = async () => {
  const language = useUserStore.getState().selectedLanguage?.code || 'en';
  const country = useUserStore.getState().selectedCountry || 'GR';

  try {
    const response = await httpClient.get<EventGroupResponse>(`${Config.BASE_URL_HOME_API}/_api/events/settings`, {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error: any) {
    if (error?.code === 'RESPONSE_TOO_LARGE') {
      // Response exceeds safe size limit — use MMKV-persisted eventSettings from previous session.
      // Return null to signal onSuccess to skip setEventSettings and preserve cached data.
      return null;
    }
    logEvent('get_event_settings_failed', formatApiErrorParams(error));
    throw error;
  }
};

export const fetchHomeVenues = async () => {
  const language = useUserStore.getState().selectedLanguage?.code || 'en';
  const country = useUserStore.getState().selectedCountry || 'GR';

  try {
    const response = await httpClient.get<EventGroupResponse>(`${Config.BASE_URL_HOME_API}/_api/home/venues`, {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_home_venues_failed', formatApiErrorParams(error));
    throw error;
  }
};

export const fetchVenues = async () => {
  const language = useUserStore.getState().selectedLanguage?.code || 'en';
  const country = useUserStore.getState().selectedCountry || 'GR';
  try {
    const response = await httpClient.get<EventGroupResponse>(`${Config.BASE_URL_HOME_API}/_api/venues`, {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_venues_failed', formatApiErrorParams(error));
    throw error;
  }
};

export const fetchKeywords = async () => {
  const country = useUserStore.getState().selectedCountry || 'GR';
  const language = useUserStore.getState().selectedLanguage?.code || 'GR';
  try {
    const response = await httpClient.get<EventGroupResponse>(`${Config.BASE_URL_HOME_API}/_api/home/keywords`, {
      params: {
        country: country,
        lang: language
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_home_keywords_failed', formatApiErrorParams(error));
  }
};

export const fetchSearchTiles = async () => {
  const country = useUserStore.getState().selectedCountry || 'GR';
  const language = useUserStore.getState().selectedLanguage?.code || 'GR';
  
  try {
    const response = await httpClient.get<SearchTileResponse>(`${Config.BASE_URL_HOME_API}/_api/home/tiles`, {
      params: {
        country: country,
        lang: language
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('get_search_tiles_failed', formatApiErrorParams(error));
    throw error;
  }
};
