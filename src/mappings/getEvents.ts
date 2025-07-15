import dayjs, { Dayjs } from 'dayjs';

import {
  CategoryRelations,
  Entity,
  EventDate,
  EventEntity,
  EventGroup,
  EventGroupResponse,
  HomeEventEntity,
  VenueEntity,
  HomeVenueResponse,
  HomeVenue,
  HomeVenueEntity,
} from '../types/events';
import { ACCESSIBILITY_OPTIONS } from '../constants/search';

const getSortedEvents = (dates: string[]): Dayjs[] => {
  if (!dates || dates.length === 0) return [dayjs()];

  return dates.map((d) => dayjs(d)).sort((a, b) => a.valueOf() - b.valueOf());
};
const getEventDate = (dates: Dayjs[]): string => {
  const first = dates[0];
  const last = dates[dates.length - 1];

  if (dates.length === 1 || first.isSame(last, 'day')) {
    return first.format('D MMM');
  }

  const sameMonth = first.month() === last.month() && first.year() === last.year();
  return sameMonth
    ? `${first.format('D')} - ${last.format('D MMM')}`
    : `${first.format('D MMM')} - ${last.format('D MMM')}`;
};

const getAccessibility = (event: EventEntity) => {
  return Object.values(ACCESSIBILITY_OPTIONS)
    .filter((option) => event?.accessibility & option.bit)
    .map((result) => result.id);
};

export const mapHomeEventData = (events: HomeEventEntity[]): { finalEvents: Entity<HomeEventEntity> } => {
  if (events.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalEvents = {
    byId: {},
    ids: [],
  };

  events.map((event: HomeEventEntity) => {
    finalEvents.byId = {
      ...finalEvents.byId,

      [event.eventGroupId]: {
        id: event.eventGroupId,
        categoryId: event.categoryId,
        name: event.name,
        date: getEventDate([dayjs(event.nextEventDate), dayjs(event.lastEventDate)]),
        venue: event.venueName,
        imageUrl: `https://www.more.com${event.imageUrl}`,
        isCarousel: event.isCarousel,
        isPopular: event.isPopular,
        isFeatured: event.isFeatured,
        isRecentlyAdded: event.isRecentlyAdded,
        redirectUrl: event.redirectUrl,
      },
    };
    finalEvents.ids = [...finalEvents.ids, event.eventGroupId];
  });
  return finalEvents;
};

export const mapEventGroups = (result: EventGroupResponse): { finalEvents: Entity<EventEntity>; tags: string[] } => {
  if (result.groups.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalEvents = {
    byId: {},
    ids: [],
  };

  result.groups.map((event: EventGroup) => {
    const dates = result.dates
      .filter((date: EventDate) => date.eventGroupId === event.eventGroupId)
      .map((date) => date.eventDate);
    const sortedDates = getSortedEvents(dates);
    finalEvents.byId = {
      ...finalEvents.byId,

      [event.eventGroupId]: {
        id: event.eventGroupId,
        categoryId: event.categoryId,
        subCategoryIds: event.subCategories,
        name: event.name,
        dates: sortedDates,
        date: getEventDate(sortedDates),
        venueId: event.venueId,
        imageUrl: event.imageUrl ?? `https://www.more.com${event.imageUrl}`,
        redirectUrl: event.redirectUrl,
        hasAvailableSeats: event.occupancy !== 100.0,
        popularity: event.popularity,
        tags: event.tags,
      },
    };
    finalEvents.ids = [...finalEvents.ids, event.eventGroupId];
  });
  return { finalEvents, tags: result.tags };
};

export const mapVenueData = (
  venues: any[],
): {
  venues: Entity<VenueEntity>;
  venueCities: Entity<{ city: string; venueIds: number[]; area: string }>;
  venueAreas: Entity<{ area: string; cityIds: string[] }>;
} => {
  const venueEntities: Entity<VenueEntity> = { byId: {}, ids: [] };
  const venueCities: Entity<{ id: string; venueIds: number[]; area: string }> = { byId: {}, ids: [] };
  const venueAreas: Entity<{ id: string; cityIds: string[] }> = { byId: {}, ids: [] };

  venues.forEach((venue) => {
    const { id, name, latitude, longitude, city, area, redirectUrl } = venue;

    // venues
    venueEntities.byId[id] = { id, name, latitude, longitude, city, area, redirectUrl };
    venueEntities.ids.push(id);

    // cities
    if (!venueCities.byId[city]) {
      venueCities.byId[city] = { id: city, venueIds: [], area };
      venueCities.ids.push(city);
    }
    venueCities.byId[city].venueIds.push(id);

    // areas
    if (!venueAreas.byId[area]) {
      venueAreas.byId[area] = { id: area, cityIds: [] };
      venueAreas.ids.push(area);
    }
    if (!venueAreas.byId[area].cityIds.includes(city)) {
      venueAreas.byId[area].cityIds.push(city);
    }
  });

  return {
    venues: venueEntities,
    venueCities,
    venueAreas,
  };
};

export const mapHomeVenueData = (homeVenues: HomeVenueResponse) => {
  console.log({homeVenues})
  if (homeVenues.length === 0) return;

  let finalVenues: Entity<HomeVenueEntity> = {
    byId: {},
    ids: [],
  };

  homeVenues.map((homeVenue: HomeVenue) => {
    finalVenues.byId[homeVenue.venueName] = {
      name: homeVenue.venueName,
      redirectUrl: homeVenue.venueUrl,
    };
    finalVenues.ids = [...finalVenues.ids, homeVenue.venueName];
  });

  return finalVenues;
};

export const mapCategoriesData = (categories: string[], categoryRelations: CategoryRelations[]): any => {
  if (categories.length === 0) {
    return {
      byId: {},
      ids: [],
    };
  }

  let finalCategories = {
    byId: {},
    ids: [] as string[],
  };

  const validCategories = categories.filter((category) => /^[a-zA-Z]+$/.test(category));

  validCategories.map((category: string) => {
    const relation = categoryRelations.find((rel) => rel.mainCategory === category);

    finalCategories.byId[category] = {
      id: category,
      name: category,
      subCategories: relation?.subCategories || [],
    };
    finalCategories.ids = [...finalCategories.ids, category];
  });

  finalCategories.byId['all'] = {
    id: 'all',
    name: 'All events',
    subCategories: finalCategories.ids,
  };

  finalCategories.ids = ['all', ...finalCategories.ids];

  return finalCategories;
};
