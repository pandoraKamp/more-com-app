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
  startDate: string; // ISO date string
  endDate: string | null;
  venueIds: number[];
  country: AvailableCountries;
  imageUrl: string;
  isCarousel: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  isRecentlyAdded: boolean;
};

export type VenueEntity = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
};
