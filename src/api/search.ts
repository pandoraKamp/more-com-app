import httpClient from './httpClient';
import { SearchResponse } from '../types/events';
import Config from 'react-native-config';
import { useUserStore } from '@store';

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
  } catch (error) {
    console.log('failed to fetch search results', error);
  }
};
