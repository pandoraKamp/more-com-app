import Config from 'react-native-config';

import httpClient from './httpClient';

const BASE = Config.BASE_URL_HOME;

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
  info: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
}

export const fetchVenueDetails = async (venueCode: string, country: string, lang: string): Promise<VenueResponse> => {
  const response = await httpClient.get(`${BASE}/_api/venues/${venueCode}`, { params: { country, lang } });
  return response.data;
};
