import Config from 'react-native-config';

import httpClient from './httpClient';

const BASE = Config.BASE_URL_HOME;

export interface ArtistResponse {
  nodeId: number;
  title: string;
  profileImg: string;
  spotifyId: string | null;
  tmdbId: number | null;
  description: string;
  largeBanner: string | null;
  websiteUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tikTokUrl: string | null;
  youTubeUrl: string | null;
  twitterUrl: string | null;
  followers: number;
  documentUrl: string | null;
}

export interface ArtistEventGroupResponse {
  eventGroupId: string;
  title: string;
  dates: string;
  venue: string;
  image: string;
  url: string;
}

export const fetchArtistDetails = async (nodeId: number, culture: string): Promise<ArtistResponse> => {
  const response = await httpClient.get(`${BASE}/_api/artists/${nodeId}`, { params: { culture } });
  return response.data;
};

/** Mixed list of YouTube URLs and relative image paths (e.g. "/getattachment/.../image.jpg"). */
export const fetchArtistMedia = async (nodeId: number, culture: string): Promise<string[]> => {
  const response = await httpClient.get(`${BASE}/_api/artists/${nodeId}/media`, { params: { culture } });
  return response.data;
};

export const fetchArtistEventGroups = async (nodeId: number, culture: string): Promise<ArtistEventGroupResponse[]> => {
  const response = await httpClient.get(`${BASE}/_api/artists/${nodeId}/eventgroups`, { params: { culture } });
  return response.data;
};
