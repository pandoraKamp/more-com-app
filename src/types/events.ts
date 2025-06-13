import { AvailableCountries } from '../store/useUserStore';

export type Entity<Type> = {
  byId: Type;
  ids: string[];
};

export type EventEntity = {
  id: number;
  categoryId: number;
  subCategoryIds: number[];
  name: string;
  dates: string[]; // ISO date strings
  venueIds: number[];
  country: AvailableCountries;
  imageUrl: string;
  isCarousel: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  isRecentlyAdded: boolean;
  redirectUrl: string;
  tags: string[];
};

export type VenueEntity = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  city: string;
  area: string;
  redirectUrl: string;
};
