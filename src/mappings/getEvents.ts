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
  KeywordEntity,
  KeywordResponse,
  HomeKeyword,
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
    if (!finalEvents.byId[event.eventGroupId]) {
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
    }
  });
  return finalEvents;
};

export const mapEventGroups = (result: EventGroupResponse): { finalEvents: Entity<EventEntity> } => {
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
    if (!event.redirectUrl || event.redirectUrl === '') return;
    if (!finalEvents.byId[event.eventGroupId]) {
      const dates = result.dates
        .filter((date: EventDate) => date.eventGroupId === event.eventGroupId)
        .map((date) => date.eventDate);
      const sortedDates = getSortedEvents(dates);
      finalEvents.byId = {
        ...finalEvents.byId,

        [event.eventGroupId]: {
          id: event.eventGroupId,
          categoryId: event.additionalCategories[0],
          subCategoryIds: event.subCategories[0] !== 'empty' ? event.subCategories : [],
          name: event.title,
          dates: sortedDates,
          date: getEventDate(sortedDates),
          dateCreated: dayjs(event.createdDate),
          venueId: event.venueId,
          venue: event.venueName,
          imageUrl: event.imageUrl ? `https://www.more.com${event.imageUrl}` : null,
          redirectUrl: event.redirectUrl ?? event.redirectUrl,
          hasAvailableSeats: event.occupancy !== 100.0,
          popularity: event.popularity,
          tags: event.tags,
        },
      };
      finalEvents.ids = [...finalEvents.ids, event.eventGroupId];
    }
  });
  return finalEvents;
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
    if (!venueEntities.byId[venue.id]) {
      const { id, name, latitude, longitude, city, area, redirectUrl } = venue;

      // venues
      venueEntities.byId[id] = { id, name, latitude, longitude, city, area, redirectUrl };
      venueEntities.ids.push(id);

      // cities
      if (!venueCities.byId[city] && city !== '') {
        venueCities.byId[city] = { id: city, venueIds: [], area };
        venueCities.ids.push(city);
      }
      venueCities.byId[city].venueIds.push(id);

      // areas
      if (!venueAreas.byId[area] && area !== '') {
        venueAreas.byId[area] = { id: area, cityIds: [] };
        venueAreas.ids.push(area);
      }
      if (area !== '' && !venueAreas.byId[area].cityIds.includes(city)) {
        venueAreas.byId[area].cityIds.push(city);
      }
    }
  });

  return {
    venues: venueEntities,
    venueCities,
    venueAreas,
  };
};

export const mapHomeVenueData = (homeVenues: HomeVenueResponse) => {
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

export const mapCategoriesData = (
  categories: string[],
  categoryRelations: CategoryRelations[],
): Entity<{ id: string; name: string; subCategories: string[] }> => {
  const finalCategories = {
    byId: {} as Record<string, { id: string; name: string; subCategories: string[] }>,
    ids: new Set<string>(),
  };

  const validCategories = categories.filter((category) => /^[a-zA-Z]+$/.test(category));

  validCategories.forEach((category) => {
    const relation = categoryRelations.find((rel) => rel.mainCategory.toLowerCase() === category);
    const subCategorySet = new Set<string>();
    const formattedCategory = category.toLowerCase();

    if (relation?.subCategories) {
      relation.subCategories.forEach((sub) => subCategorySet.add(sub));
    }

    finalCategories.byId[formattedCategory] = {
      id: formattedCategory,
      name: formattedCategory,
      subCategories: Array.from(subCategorySet),
    };

    finalCategories.ids.add(formattedCategory);
  });

  // Add "all" category with all collected unique category ids
  finalCategories.byId['all'] = {
    id: 'all',
    name: 'All events',
    subCategories: Array.from(finalCategories.ids),
  };

  // Add 'all' to the beginning of the list
  finalCategories.ids = new Set(['all', ...finalCategories.ids]);

  // Return as regular arrays
  return {
    byId: finalCategories.byId,
    ids: Array.from(finalCategories.ids),
  };
};

export const mapSubCategoriesData = (categoryRelations: CategoryRelations[]): Entity<{ id: string; name: string }> => {
  const finalSubCategories: Entity<{ id: string; name: string }> = {
    byId: {},
    ids: [],
  };

  categoryRelations.forEach((relation) => {
    relation.subCategories.forEach((subCatId, index) => {
      if (!finalSubCategories.byId[subCatId]) {
        finalSubCategories.byId[subCatId] = {
          id: subCatId,
          name: relation.subCategoryNames[index],
        };
        finalSubCategories.ids.push(subCatId);
      }
    });
  });

  return finalSubCategories;
};

const parseQueryParams = (url: string): Record<string, string> => {
  const query = url.split('?')[1];
  if (!query) return {};

  return query
    .split('&')
    .map((pair) => pair.split('='))
    .reduce((acc, [key, value]) => {
      acc[decodeURIComponent(key)] = decodeURIComponent(value || '');
      return acc;
    }, {} as Record<string, string>);
};

export const mapKeywordsData = (keyWords: KeywordResponse): Entity<KeywordEntity> => {
  const finalKeywords: Entity<KeywordEntity> = {
    byId: {},
    ids: [],
  };

  if (!keyWords || keyWords.length === 0) return finalKeywords;

  keyWords.forEach((keyword: HomeKeyword) => {
    if (!finalKeywords.byId[keyword.id] && keyword.mobileLinkUrl !== '') {
      const params = parseQueryParams(keyword.mobileLinkUrl);
      const categoryId = params['cat'] || null;
      const subCategoryIds = params['subcat'] ? params['subcat'].split(',') : [];
      const tags = params['tags'] ? params['tags'].split(',') : [];
      const areaId = params['areaId'] ? parseInt(params['areaId'], 10) : null;

      finalKeywords.byId[keyword.id] = {
        id: keyword.id,
        title: `# ${keyword.title}`,
        type: keyword.type,
        mobileLinkUrl: keyword.mobileLinkUrl,
        url: keyword.url,
        filters: {
          tags,
          areaId,
          categoryId,
          subCategoryIds,
        },
      };

      finalKeywords.ids.push(keyword.id);
    }
  });

  return finalKeywords;
};
