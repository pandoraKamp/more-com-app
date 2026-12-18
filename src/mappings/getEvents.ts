import dayjs from 'dayjs';

import Config from 'react-native-config';

import {
  CategoryRelations,
  Entity,
  EventEntity,
  EventGroup,
  EventGroupResponse,
  HomeEventEntity,
  VenueEntity,
  HomeVenueResponse,
  HomeVenueEntity,
  KeywordEntity,
  KeywordResponse,
  CarouselResponse,
  EventSettingsResponse,
  SearchTileEntity,
  SearchTileResponse,
} from '../types/events';

/**
 * Helper function to build a map of items to their minimum event popularity
 * @param eventGroups - Array of event groups
 * @param getItemsFromEvent - Function to extract items (tags/subcategories) from an event
 * @returns Map of item -> minimum popularity value
 */
const buildItemMinPopularityMap = (
  eventGroups: EventGroupResponse['groups'],
  getItemsFromEvent: (event: EventGroup) => string[] | undefined,
): Map<string, number> => {
  const itemMinPopularity = new Map<string, number>();

  for (let i = 0; i < eventGroups.length; i++) {
    const event = eventGroups[i];
    const eventPopularity = event.popularity || Number.MAX_SAFE_INTEGER;
    const items = getItemsFromEvent(event);

    if (items && items.length > 0 && items[0] !== 'empty') {
      for (let j = 0; j < items.length; j++) {
        const item = items[j];
        const currentMin = itemMinPopularity.get(item) || Number.MAX_SAFE_INTEGER;
        if (eventPopularity < currentMin) {
          itemMinPopularity.set(item, eventPopularity);
        }
      }
    }
  }

  return itemMinPopularity;
};

/**
 * Helper function to sort items by their minimum event popularity (ascending)
 * @param items - Array of items to sort
 * @param popularityMap - Map of item -> minimum popularity
 * @returns Sorted array (least popular first)
 */
const sortByMinPopularity = (items: string[], popularityMap: Map<string, number>): string[] => {
  return items.sort((a, b) => {
    const popularityA = popularityMap.get(a) || Number.MAX_SAFE_INTEGER;
    const popularityB = popularityMap.get(b) || Number.MAX_SAFE_INTEGER;
    return popularityA - popularityB;
  });
};

export const getEventDate = (dates: string[], locale: string = 'en'): string => {
  if (!dates || dates.length === 0) return '';

  // Sort dates ascending
  const sorted = [...dates].sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  const first = new Date(sorted[0]);
  const last = new Date(sorted[sorted.length - 1]);

  const formatDayMonth = (date: Date) => `${date.getDate()} ${date.toLocaleString(locale, { month: 'short' })}`;

  const formatDayMonthYear = (date: Date) =>
    `${date.getDate()} ${date.toLocaleString(locale, { month: 'short' })} ${date.getFullYear()}`;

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
    return `${first.getDate()} - ${last.getDate()} ${last.toLocaleString(locale, { month: 'short' })}`;
  }

  if (isSameYear) {
    // Different months same year: "17 Jul - 20 Aug"
    return `${formatDayMonth(first)} - ${formatDayMonth(last)}`;
  }

  // Different years: "17 Jul - 20 Jan 2026"
  return `${formatDayMonth(first)} - ${formatDayMonthYear(last)}`;
};

export const mapHomeEventData = (events: HomeEventEntity[]): Entity<any> => {
  if (!events || events.length === 0) {
    return {
      byId: {},
      ids: [],
    };
  }

  const byId: Record<number, any> = {};
  const ids: string[] = [];

  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const eventId = event.eventGroupId;

    if (!byId[eventId]) {
      byId[eventId] = {
        id: eventId,
        code: event.eventGroupCode,
        categoryId: event.categoryId,
        name: event.name,
        dates: [event.nextEventDate, event.lastEventDate],
        customDateLabel: event.customDateLabel,
        venue: event.venueName,
        imageUrl: `https://www.more.com${event.imageUrl}`,
        mobileImageUrl: `https://www.more.com${event.mobileImageUrl ?? event.imageUrl}`,
        isCarousel: event.isCarousel,
        isPopular: event.isPopular,
        isFeatured: event.isFeatured,
        isRecentlyAdded: event.isRecentlyAdded,
        redirectUrl: event.redirectUrl,
      };
      ids.push(String(eventId));
    }
  }

  return { byId, ids };
};

export const mapCarouselEventData = (events: CarouselResponse): Entity<any> => {
  if (!events || events.length === 0) {
    return {
      byId: {},
      ids: [],
    };
  }

  const byId: Record<number, any> = {};
  const ids: string[] = [];

  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const eventId = event.eventGroupId;

    if (!byId[eventId]) {
      byId[eventId] = {
        id: eventId,
        imageUrl: `https://www.more.com${event.imageUrl}`,
        redirectUrl: event.redirectUrl,
        eventGroupId: event.eventGroupId,
        code: event.eventGroupCode,
        name: event.title,
      };
      ids.push(String(eventId));
    }
  }

  return { byId, ids };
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
      code: event.eventGroupCode,
      cmsNodeId: event.cmsNodeId,
      categoryId: event.additionalCategories[0],
      subCategoryIds: event.subCategories[0] !== 'empty' ? event.subCategories : [],
      name: event.title,
      dates: groupDates,
      dateCreated: dayjs(event.createdDate),
      venueId: event.venueId,
      venueIds: event.venueIds,
      venue: event.venueName,
      imageUrl: event.imageUrl ? `https://www.more.com${event.mobileImageUrl ?? event.imageUrl}` : null,
      redirectUrl: event.redirectUrl,
      hasAvailableSeats: event.occupancy !== 100.0,
      popularity: event.popularity,
      tags: event.tags,
    };

    ids.push(eventId);
  });

  return { byId, ids };
};

export const mapEventSettings = (eventsSettings: EventSettingsResponse): Entity<any> => {
  if (eventsSettings.length === 0) {
    return { byId: {}, ids: [] };
  }

  const byId: Record<number, any> = {};
  const ids: string[] = [];

  for (let i = 0; i < eventsSettings.length; i++) {
    const eventSetting = eventsSettings[i];
    const eventId = eventSetting.eventGroupId;

    byId[eventId] = {
      accessibilityOptions: eventSetting.accessibilityOptions,
      hasParking: eventSetting.hasParking,
      hasSeats: eventSetting.hasSeats,
    };
    ids.push(String(eventId));
  }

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
  const areaCitySets = new Map<string, Set<string>>();

  for (let i = 0; i < venues.length; i++) {
    const { id, name, latitude, longitude, city, area, venueUrl, areaId, code } = venues[i];

    if (!venueEntities.byId[id]) {
      venueEntities.byId[id] = { id, name, latitude, longitude, city, area, venueUrl, areaId, code };
      venueEntities.ids.push(id);

      if (city && city !== '' && city !== '-' && !city.includes('[OLD]')) {
        if (!venueCities.byId[city]) {
          venueCities.byId[city] = { city, venueIds: [], area };
          venueCities.ids.push(city);
        }
        venueCities.byId[city].venueIds.push(id);
      }

      if (area && area !== '-' && !area.includes('[OLD]')) {
        if (!venueAreas.byId[area]) {
          venueAreas.byId[area] = { area, cityIds: [] };
          venueAreas.ids.push(area);
          areaCitySets.set(area, new Set<string>());
        }
        // Use Set to track cities instead of includes() which is O(n)
        const citySet = areaCitySets.get(area);
        if (city && city !== '-' && !city.includes('[OLD]') && citySet && !citySet.has(city)) {
          venueAreas.byId[area].cityIds.push(city);
          citySet.add(city);
        }
      }
    }
  }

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

  for (let i = 0; i < homeVenues.length; i++) {
    const venueName = homeVenues[i].venueName.trim();
    const { venueCode } = homeVenues[i];

    // Remove the fixed domain prefix - use slice for better performance
    const venueUrl = homeVenues[i].venueUrl;
    const redirectUrl = venueUrl.startsWith('https://www.more.com/gr-el/')
      ? venueUrl.slice(26)
      : venueUrl.replace('https://www.more.com/gr-el/', '/');

    finalVenues.byId[venueName] = {
      name: venueName,
      redirectUrl,
      // Some venues come without a code: calling startsWith on it threw and dropped every venue
      venueCode: venueCode ?? undefined,
      isVenue: !venueCode?.startsWith('evg'),
    };

    finalVenues.ids.push(venueName);
  }

  return finalVenues;
};

export const mapCategoriesData = (
  categories: string[],
  categoryRelations: CategoryRelations[],
  eventGroups?: EventGroupResponse['groups'],
): Entity<{ id: string; name: string; subCategories: string[] }> => {
  const finalCategories: Entity<{ id: string; name: string; subCategories: string[] }> = {
    byId: {},
    ids: [],
  };

  // Pre-compile regex for better performance
  const alphaRegex = /^[a-zA-Z]+$/;
  const relationMap = new Map<string, CategoryRelations>();
  const uniqueCategoryIds = new Set<string>();

  // Build a Set of subcategories that have events for efficient filtering
  const subCategoriesWithEvents = new Set<string>();
  // Build popularity map using helper
  const subCategoryMinPopularity = eventGroups
    ? buildItemMinPopularityMap(eventGroups, (event) => event.subCategories)
    : new Map<string, number>();

  if (eventGroups) {
    for (let i = 0; i < eventGroups.length; i++) {
      const event = eventGroups[i];
      if (event.subCategories && event.subCategories[0] !== 'empty') {
        for (let j = 0; j < event.subCategories.length; j++) {
          subCategoriesWithEvents.add(event.subCategories[j]);
        }
      }
    }
  }

  // Build relation map
  for (let i = 0; i < categoryRelations.length; i++) {
    relationMap.set(categoryRelations[i].mainCategory.toLowerCase(), categoryRelations[i]);
  }

  // Process categories
  for (let i = 0; i < categories.length; i++) {
    const category = categories[i];
    if (!alphaRegex.test(category)) continue;

    const key = category.toLowerCase();
    const relation = relationMap.get(key);
    let subCategories: string[] = [];

    if (relation?.subCategories) {
      // Use Set for deduplication, then convert to array
      const subCategorySet = new Set(relation.subCategories);
      const allSubCategories = Array.from(subCategorySet);

      // Filter out subcategories that don't have events (only if we have event data)
      if (eventGroups && subCategoriesWithEvents.size > 0) {
        subCategories = allSubCategories.filter((subCat) => subCategoriesWithEvents.has(subCat));
        // Sort by minimum popularity using helper
        sortByMinPopularity(subCategories, subCategoryMinPopularity);
      } else {
        subCategories = allSubCategories;
      }
    }

    finalCategories.byId[key] = {
      id: key,
      name: key,
      subCategories,
    };

    finalCategories.ids.push(key);
    uniqueCategoryIds.add(key);
  }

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

  for (let i = 0; i < categoryRelations.length; i++) {
    const { subCategories, subCategoryNames } = categoryRelations[i];

    if (!Array.isArray(subCategories) || !Array.isArray(subCategoryNames)) continue;

    const len = Math.min(subCategories.length, subCategoryNames.length);
    for (let j = 0; j < len; j++) {
      const subCatId = subCategories[j];
      const subCatName = subCategoryNames[j];

      // Avoid duplicates and ensure name exists
      if (!finalSubCategories.byId[subCatId] && subCatName) {
        finalSubCategories.byId[subCatId] = {
          id: subCatId,
          name: subCatName,
        };
        finalSubCategories.ids.push(subCatId);
      }
    }
  }

  return finalSubCategories;
};

const parseQueryParams = (url: string): Record<string, string> => {
  const queryIndex = url.indexOf('?');
  if (queryIndex === -1) return {};

  const query = url.slice(queryIndex + 1);
  const params: Record<string, string> = {};
  const pairs = query.split('&');

  for (let i = 0; i < pairs.length; i++) {
    const eqIndex = pairs[i].indexOf('=');
    if (eqIndex === -1) continue;

    const key = decodeURIComponent(pairs[i].slice(0, eqIndex));
    const value = decodeURIComponent(pairs[i].slice(eqIndex + 1) || '');
    params[key] = value;
  }

  return params;
};

export const mapKeywordsData = (keyWords: KeywordResponse): Entity<KeywordEntity> => {
  const finalKeywords: Entity<KeywordEntity> = {
    byId: {},
    ids: [],
  };

  if (!keyWords || keyWords.length === 0) return finalKeywords;

  for (let i = 0; i < keyWords.length; i++) {
    const keyword = keyWords[i];
    const mobileLinkUrl = keyword.mobileLinkUrl;

    if (!finalKeywords.byId[keyword.id] && mobileLinkUrl !== 'https://travel.more.com' && mobileLinkUrl !== '') {
      const params = parseQueryParams(mobileLinkUrl);
      const categoryId = params['cat'] || null;
      const subcatParam = params['subcat'];
      const tagsParam = params['tags'];
      const areaIdParam = params['areaId'];

      finalKeywords.byId[keyword.id] = {
        id: keyword.id,
        title: `# ${keyword.title}`,
        type: keyword.type,
        mobileLinkUrl,
        url: keyword.url,
        filters: {
          tags: tagsParam ? tagsParam.split(',') : [],
          areaId: areaIdParam ? parseInt(areaIdParam, 10) : null,
          categoryId,
          subCategoryIds: subcatParam ? subcatParam.split(',') : [],
        },
      };

      finalKeywords.ids.push(keyword.id);
    }
  }

  return finalKeywords;
};

export const filterTagsWithEvents = (tags: string[], eventGroups?: EventGroupResponse['groups']): string[] => {
  if (!eventGroups || eventGroups.length === 0) {
    return tags;
  }

  // Build a Set of tags that have events for efficient filtering
  const tagsWithEvents = new Set<string>();
  // Build popularity map using helper
  const tagMinPopularity = buildItemMinPopularityMap(eventGroups, (event) => event.tags);

  for (let i = 0; i < eventGroups.length; i++) {
    const event = eventGroups[i];
    if (event.tags && event.tags.length > 0) {
      for (let j = 0; j < event.tags.length; j++) {
        tagsWithEvents.add(event.tags[j]);
      }
    }
  }

  // Filter tags to only include those that have events
  const filteredTags = tags.filter((tag) => tagsWithEvents.has(tag));

  // Sort by minimum popularity using helper
  sortByMinPopularity(filteredTags, tagMinPopularity);

  return filteredTags;
};

export const mapSearchTilesData = (tiles: SearchTileResponse): Entity<SearchTileEntity> => {
  const finalTiles: Entity<SearchTileEntity> = {
    byId: {},
    ids: [],
  };

  if (!tiles || tiles.length === 0) return finalTiles;

  // Sort tiles by sortOrder
  const sortedTiles = [...tiles].sort((a, b) => a.sortOrder - b.sortOrder);

  for (let i = 0; i < sortedTiles.length; i++) {
    const tile = sortedTiles[i];
    const params = parseQueryParams(tile.mobileLinkUrl);
    const categoryId = params['cat'] || null;
    const subcatParam = params['subcat'];
    const tagsParam = params['tags'];
    const areaIdParam = params['areaId'];

    finalTiles.byId[tile.id] = {
      id: tile.id,
      title: tile.title,
      mobileLinkUrl: tile.mobileLinkUrl,
      imageUrl: `${Config.CDN_BASE_URL}${tile.imageUrl}`,
      videoUrl: tile.posterUrl ? `${Config.CDN_BASE_URL}${tile.posterUrl}` : null,
      filters: {
        tags: tagsParam ? tagsParam.split(',') : [],
        areaIds: areaIdParam ? areaIdParam.split(',').map((id) => parseInt(id, 10)) : [],
        categoryId,
        subCategoryIds: subcatParam ? subcatParam.split(',') : [],
      },
    };

    finalTiles.ids.push(tile.id);
  }

  return finalTiles;
};
