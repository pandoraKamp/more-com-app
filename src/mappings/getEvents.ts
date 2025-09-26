import dayjs, { Dayjs } from 'dayjs';

import {
  CategoryRelations,
  Entity,
  EventEntity,
  EventGroupResponse,
  HomeEventEntity,
  VenueEntity,
  HomeVenueResponse,
  HomeVenueEntity,
  KeywordEntity,
  KeywordResponse,
  HomeKeyword,
  CarouselEventEntity,
  CarouselResponse,
} from '../types/events';
import { ACCESSIBILITY_OPTIONS } from '../constants/search';

export const getEventDate = (dates: string[]): string => {
  if (!dates || dates.length === 0) return '';

  // Sort dates ascending
  const sorted = [...dates].sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  const first = new Date(sorted[0]);
  const last = new Date(sorted[sorted.length - 1]);

  const formatDayMonth = (date: Date) => `${date.getDate()} ${date.toLocaleString('en', { month: 'short' })}`;

  const formatDayMonthYear = (date: Date) =>
    `${date.getDate()} ${date.toLocaleString('en', { month: 'short' })} ${date.getFullYear()}`;

  const isSameDay =
    first.getFullYear() === last.getFullYear() &&
    first.getMonth() === last.getMonth() &&
    first.getDate() === last.getDate();

  if (isSameDay) {
    // Single date with year
    return formatDayMonthYear(first);
  }

  const isSameYear = first.getFullYear() === last.getFullYear();
  const isSameMonth = isSameYear && first.getMonth() === last.getMonth();

  if (isSameMonth) {
    // Same month and year: "17 - 20 Aug"
    return `${first.getDate()} - ${last.getDate()} ${last.toLocaleString('en', { month: 'short' })}`;
  }

  if (isSameYear) {
    // Different months same year: "17 Jul - 20 Aug"
    return `${formatDayMonth(first)} - ${formatDayMonth(last)}`;
  }

  // Different years: "17 Jul - 20 Jan 2026"
  return `${formatDayMonth(first)} - ${formatDayMonthYear(last)}`;
};

export const mapHomeEventData = (events: HomeEventEntity[]): { finalEvents: Entity<HomeEventEntity> } => {
  if (!events || events.length === 0)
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
          dates: [event.nextEventDate, event.lastEventDate],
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

export const mapCarouselEventData = (events: CarouselResponse): { finalEvents: Entity<CarouselEventEntity> } => {
  if (!events || events.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalEvents = {
    byId: {},
    ids: [],
  };
  events.map((event: CarouselEventEntity) => {
    if (!finalEvents.byId[event.eventGroupId]) {
      finalEvents.byId = {
        ...finalEvents.byId,

        [event.eventGroupId]: {
          id: event.eventGroupId,
          imageUrl: `https://www.more.com${event.imageUrl}`,
          redirectUrl: event.redirectUrl,
        },
      };
      finalEvents.ids = [...finalEvents.ids, event.eventGroupId];
    }
  });
  return finalEvents;
};

export const mapEventGroups = (result: EventGroupResponse): Entity<EventEntity> => {
  if (!result.groups.length) {
    return {
      byId: {},
      ids: [],
    };
  }

  // Pre-group dates by eventGroupId
  const groupedDates = result.dates.reduce((acc, { eventGroupId, eventDate }) => {
    if (!acc[eventGroupId]) acc[eventGroupId] = [];
    acc[eventGroupId].push(eventDate);
    return acc;
  }, {} as Record<number, string[]>);

  const byId: Record<string, EventEntity> = {};
  const ids: string[] = [];

  result.groups.forEach((event) => {
    if (!event.redirectUrl || !event.additionalCategories?.length) return;

    const eventId = event.eventGroupId;
    if (byId[eventId]) return;

    const groupDates = groupedDates[event.eventGroupId] ?? [];

    byId[eventId] = {
      id: eventId,
      cmsNodeId: event.cmsNodeId,
      categoryId: event.additionalCategories[0],
      subCategoryIds: event.subCategories[0] !== 'empty' ? event.subCategories : [],
      name: event.title,
      dates: groupDates,
      dateCreated: dayjs(event.createdDate),
      venueId: event.venueId,
      venue: event.venueName,
      imageUrl: event.imageUrl ? `https://www.more.com${event.imageUrl}` : null,
      redirectUrl: event.redirectUrl,
      hasAvailableSeats: event.occupancy !== 100.0,
      popularity: event.popularity,
      tags: event.tags,
    };

    ids.push(eventId);
  });

  return { byId, ids };
};

export const mapEventSettings = ({
  events,
  eventsSettings,
}: {
  events: Entity<EventEntity>;
  eventsSettings: EventGroupResponse;
}): Entity<EventEntity> => {
  if (!eventsSettings) {
    return events;
  }

  const byId: Record<string, EventEntity> = {};
  const ids: string[] = [];

  eventsSettings.forEach((eventSetting) => {
    const eventId = eventSetting.eventGroupId;
    const existingEvent = events.byId[eventId];

    if (existingEvent) {
      byId[eventId] = {
        ...existingEvent,
        accessibilityOptions: {
          hasWheelchair: eventSetting.hasWheelchair,
          hasRestroom: eventSetting.hasRestroom,
          hasRamps: eventSetting.hasRamps,
          hasEmergencyExits: eventSetting.hasEmergencyExits,
          hasElevator: eventSetting.hasElevator,
          hasParking: eventSetting.hasParking,
          hasHearingAid: eventSetting.hasHearingAid,
          hasVisualAid: eventSetting.hasVisualAid,
          hasCompanion: eventSetting.hasCompanion,
          hasServiceDogsAllowed: eventSetting.hasServiceDogsAllowed,
          hasSubtitles: eventSetting.hasSubtitles,
        },
        hasParking: eventSetting.hasParking,
        hasSeats: eventSetting.hasSeats,
      };
    }
    ids.push(eventId);
  });

  return { byId, ids };
};

export const mapVenueData = (
  venues: any[],
): {
  venues: Entity<VenueEntity>;
  venueCities: Entity<{ city: string; venueIds: number[]; area: string }>;
  venueAreas: Entity<{ area: string; cityIds: string[] }>;
} => {
  const venueEntities: Entity<VenueEntity> = { byId: {}, ids: [] };
  const venueCities: Entity<{ city: string; venueIds: number[]; area: string }> = { byId: {}, ids: [] };
  const venueAreas: Entity<{ area: string; cityIds: string[] }> = { byId: {}, ids: [] };

  venues.forEach((venue) => {
    const { id, name, latitude, longitude, city, area, redirectUrl, areaId } = venue;

    if (!venueEntities.byId[id]) {
      venueEntities.byId[id] = { id, name, latitude, longitude, city, area, redirectUrl, areaId };
      venueEntities.ids.push(id);

      if (city) {
        if (!venueCities.byId[city]) {
          venueCities.byId[city] = { city, venueIds: [], area };
          venueCities.ids.push(city);
        }
        venueCities.byId[city].venueIds.push(id);
      }

      if (area) {
        if (!venueAreas.byId[area]) {
          venueAreas.byId[area] = { area, cityIds: [] };
          venueAreas.ids.push(area);
        }
        if (city && !venueAreas.byId[area].cityIds.includes(city)) {
          venueAreas.byId[area].cityIds.push(city);
        }
      }
    }
  });

  return {
    venues: venueEntities,
    venueCities,
    venueAreas,
  };
};

export const mapHomeVenueData = (homeVenues: HomeVenueResponse): Entity<HomeVenueEntity> => {
  const finalVenues: Entity<HomeVenueEntity> = {
    byId: {},
    ids: [],
  };

  if (!homeVenues || homeVenues.length === 0) return finalVenues;

  homeVenues.forEach((homeVenue) => {
    finalVenues.byId[homeVenue.venueName] = {
      name: homeVenue.venueName,
      redirectUrl: homeVenue.venueUrl,
    };
    finalVenues.ids.push(homeVenue.venueName);
  });

  return finalVenues;
};

export const mapCategoriesData = (
  categories: string[],
  categoryRelations: CategoryRelations[],
): Entity<{ id: string; name: string; subCategories: string[] }> => {
  const finalCategories: Entity<{ id: string; name: string; subCategories: string[] }> = {
    byId: {},
    ids: [],
  };

  const validCategories = categories.filter((category) => /^[a-zA-Z]+$/.test(category));
  const relationMap = new Map<string, CategoryRelations>();

  categoryRelations.forEach((rel) => {
    relationMap.set(rel.mainCategory.toLowerCase(), rel);
  });

  const uniqueCategoryIds = new Set<string>();

  validCategories.forEach((category) => {
    const key = category.toLowerCase();
    const relation = relationMap.get(key);
    const subCategorySet = new Set<string>();

    relation?.subCategories?.forEach((sub) => subCategorySet.add(sub));

    finalCategories.byId[key] = {
      id: key,
      name: key,
      subCategories: Array.from(subCategorySet),
    };

    finalCategories.ids.push(key);
    uniqueCategoryIds.add(key);
  });

  // Add "all" category
  finalCategories.byId['all'] = {
    id: 'all',
    name: 'All events',
    subCategories: Array.from(uniqueCategoryIds),
  };

  finalCategories.ids.unshift('all');

  return finalCategories;
};

export const mapSubCategoriesData = (categoryRelations: CategoryRelations[]): Entity<{ id: string; name: string }> => {
  const finalSubCategories: Entity<{ id: string; name: string }> = {
    byId: {},
    ids: [],
  };

  categoryRelations.forEach((relation) => {
    const { subCategories, subCategoryNames } = relation;

    if (!Array.isArray(subCategories) || !Array.isArray(subCategoryNames)) return;

    subCategories.forEach((subCatId, index) => {
      const subCatName = subCategoryNames[index];

      // Avoid duplicates and ensure name exists
      if (!finalSubCategories.byId[subCatId] && subCatName) {
        finalSubCategories.byId[subCatId] = {
          id: subCatId,
          name: subCatName,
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
