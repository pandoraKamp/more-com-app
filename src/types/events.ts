import { Dayjs } from 'dayjs';

export type Entity<Type> = {
  byId: Type;
  ids: string[];
};

export type EventEntity = {
  id: number;
  cmsNodeId?: number;
  categoryId: string;
  subCategoryIds: string[];
  name: string;
  dates: string[];
  dateCreated?: Dayjs;
  venueId: number;
  venue?: string;
  imageUrl: string;
  redirectUrl: string;
  hasAvailableSeats?: boolean;
  popularity?: number;
  tags: string[];
  accessibilityOptions?: {
    hasWheelchair: boolean;
    hasRestroom: boolean;
    hasRamps: boolean;
    hasEmergencyExits: boolean;
    hasElevator: boolean;
    hasParking: boolean;
    hasHearingAid: boolean;
    hasVisualAid: boolean;
    hasCompanion: boolean;
    hasServiceDogsAllowed: boolean;
    hasSubtitles: boolean;
  };
  hasParking?: boolean;
  hasSeats?: boolean;
};

export type HomeEventEntity = {
  eventGroupId: number;
  eventGroupCode: string;
  categoryId: number;
  name: string;
  customDateLabel: string;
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
  venueIds: number[];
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

export type EventSettingsResponse = EventSettings[];

export type EventSettings = {
  eventId: number;
  eventGroupId: number;
  venueId: number;
  eventDate: string;
  producername: string;
  hasSeats: boolean;
  hasParking: boolean;
  intermission: number;
  durationInMinutes: number;
  accessibilityOptions: {
    hasWheelchair: boolean;
    hasRestroom: boolean;
    hasRamps: boolean;
    hasEmergencyExits: boolean;
    hasElevator: boolean;
    hasParking: boolean;
    hasHearingAid: boolean;
    hasVisualAid: boolean;
    hasCompanion: boolean;
    hasServiceDogsAllowed: boolean;
    hasSubtitles: boolean;
  };
  accessInfo: string;
  supportsVenueHourExclusion: boolean;
  isUpdateAllowed: boolean;
  iscancellationAllowed: boolean;
  checkInDateFrom: string;
  saleBefore: string;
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
  /** Venue code for /_api/venues/{code} — pending on the backend. */
  eventCode?: string;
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

export type SearchResponse = {
  term: string;
  results: {
    events: Result[];
    venues: Result[];
    artists: Result[];
  };
};

export type Result = {
  description: string;
  resultId: number;
  title: string;
  type: string;
  url: string;
  code: string;
  /** Venue results: venue code for /_api/venues/{code} — pending on the backend. */
  eventCode?: string;
};

export type SearchTile = {
  id: string;
  title: string;
  url: string;
  mobileLinkUrl: string;
  imageUrl: string;
  posterUrl: string;
  sortOrder: number;
};

export type SearchTileResponse = SearchTile[];

export type SearchTileEntity = {
  id: string;
  title: string;
  mobileLinkUrl: string;
  imageUrl: string;
  videoUrl: string;
  filters: {
    tags: string[];
    areaIds: number[];
    categoryId: string | null;
    subCategoryIds: string[];
  };
};
