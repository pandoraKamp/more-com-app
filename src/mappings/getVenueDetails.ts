import Config from 'react-native-config';

import type { VenueResponse } from '../api/venue';

export interface MappedVenue {
  id: number;
  code: string;
  name: string;
  city: string | null;
  area: string | null;
  address: string | null;
  phones: string | null;
  email: string | null;
  latitude: string | null;
  longitude: string | null;
  supportsSeatSelection: boolean;
  /** HTML */
  info: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
}

const orNull = (value?: string | null) => (value && value.trim() ? value.trim() : null);

const absoluteUrl = (url?: string | null) => {
  const value = orNull(url);
  if (!value) return null;
  return /^https?:\/\//.test(value) ? value : `${Config.BASE_URL_HOME}/${value.replace(/^\/+/, '')}`;
};

export function mapVenue(raw: VenueResponse): MappedVenue {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name ?? '',
    city: orNull(raw.city),
    area: orNull(raw.area),
    address: orNull(raw.address),
    phones: orNull(raw.phones),
    email: orNull(raw.email),
    latitude: orNull(raw.latitude),
    longitude: orNull(raw.longitude),
    supportsSeatSelection: raw.supportsSeatSelection ?? false,
    info: orNull(raw.info),
    bannerUrl: absoluteUrl(raw.bannerUrl),
    logoUrl: absoluteUrl(raw.logoUrl),
  };
}
