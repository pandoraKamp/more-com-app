import httpClient from './httpClient';
import { SearchResponse } from '../types/events';
import Config from 'react-native-config';

export const fetchSearchResults = async (searchTerm: string) => {
  try {
    const response = await httpClient.get<SearchResponse>(`${Config.BASE_URL_HOME}/_api/search`, {
      params: {
        q: searchTerm,
      },
    });
    return response.data;
  } catch (error) {
    console.log('failed to fetch search results', error);
  }
};
