import { Dayjs } from 'dayjs';

export type Entity<Type> = {
  byId: Type;
  ids: string[];
};

export type EventEntity = {
  id: number;
  categoryId: string;
  subCategoryIds: string[];
  name: string;
  dates: string[];
  venueId: number;
  imageUrl: string;
  redirectUrl: string;
  tags: string[];
};

export type HomeEventEntity = {
  eventGroupId: number;
  categoryId: number;
  name: string;
  nextEventDate: Dayjs;
  lastEventDate: Dayjs;
  venueName: number[];
  imageUrl: string;
  isCarousel: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  isRecentlyAdded: boolean;
  redirectUrl: string;
};

export type CarouselEventEntity = {
  eventGroupId: number;
  imageUrl: string;
  order: number;
  redirectUrl: string;
};

export type EventGroup = {
  eventGroupId: number;
  cmsNodeId: number;
  eventGroupCode: string;
  categoryId: number;
  additionalCategories: string[];
  subCategories: string[];
  tags: string[];
  title: string;
  name: string;
  smallDescription: string;
  createdDate: string;
  nextEventDate: string;
  lastEventDate: string;
  venueId: number;
  venueName: string;
  imageUrl: string;
  isRecentlyAdded: boolean;
  redirectUrl: string;
  ticketPrice: string;
  occupancy: number;
  popularity: number;
};

export type EventDate = {
  eventGroupId: number;
  eventDate: string;
};

export type EventGroupVenue = {
  id: number;
  venueName: string;
  cityId: number;
  areaId: number;
  categoryId: number;
  additionalCategories: string[];
  subCategories: string[];
  tags: string[];
};

export type CategoryRelations = {
  mainCategory: string;
  subCategories: string[];
  subCategoryNames: string[];
  subCategoryNamesAlt: null;
};

export type EventGroupResponse = {
  groups: EventGroup[];
  dates: EventDate[];
  categories: string[];
  tags: string[];
  categoryRelations: CategoryRelations[];
  venues: EventGroupVenue[];
};

export type HomeVenue = {
  venueName: string;
  venueUrl: string;
};

export type HomeVenueResponse = HomeVenue[];

export type CarouselItem = {
  id: number;
  eventGroupId: number;
  eventGroupCode: string;
  title: string;
  imageUrl: string;
  isCustom: boolean;
  order: number;
  redirectUrl: string;
};

export type CarouselResponse = CarouselItem[];

export type HomeVenueEntity = {
  name: string;
  redirectUrl: string;
};

export type VenueEntity = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  city: string;
  area: string;
  areaId: number;
  redirectUrl: string;
};

export type HomeKeyword = {
  id: string;
  title: string;
  url: string;
  type: 'link' | 'category';
  mobileLinkUrl: string;
};
export type KeywordResponse = HomeKeyword[];

export type KeywordEntity = {
  id: string;
  title: string;
  type: 'link' | 'category';
  mobileLinkUrl: string;
  filters: { areaId?: number; categoryId?: string; subCategoryId?: string[]; tags?: string[] };
};
