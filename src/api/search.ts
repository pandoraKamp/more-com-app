import httpClient from './httpClient';
import { SearchResponse } from '../types/events';

export const fetchSearchResults = async (searchTerm: string) => {
  try {
    const response = await httpClient.get<SearchResponse>('https://www.more.com/_api/search', {
      params: {
        q: searchTerm,
      },
    });
    return response.data;
  } catch (error) {
    console.log('failed to fetch search results', error);
  }
};
