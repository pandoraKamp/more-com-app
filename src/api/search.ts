import Config from 'react-native-config';

import httpClient from './httpClient';
import { useUserStore } from '@store';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';

import { SearchResponse } from '../types/events';

export const fetchSearchResults = async (searchTerm: string) => {
  const language = useUserStore.getState().selectedLanguage?.code || 'en';
  const country = useUserStore.getState().selectedCountry || 'GR';

  try {
    const response = await httpClient.get<SearchResponse>(`${Config.BASE_URL_HOME_API}/_api/search`, {
      params: {
        q: searchTerm,
        lang: language,
        country: country,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('search_failed', formatApiErrorParams(error, { searchTerm }));
    console.log('failed to fetch search results', error);
  }
};
