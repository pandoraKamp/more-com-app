import dayjs, { Dayjs } from 'dayjs';

import { Entity, EventEntity, VenueEntity } from '../types/events';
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

export const mapEventData = (events: any[]): { finalEvents: Entity<EventEntity>; tags: string[] } => {
  if (events.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalEvents = {
    byId: {},
    ids: [],
  };

  let tagSet: string[] = [];

  events.map((event: any) => {
    const sortedDates = getSortedEvents(event.dates);
    finalEvents.byId = {
      ...finalEvents.byId,

      [event.id]: {
        id: event.id,
        categoryId: event.categoryId,
        subCategoryIds: event.subCategoryIds,
        name: event.name,
        dates: sortedDates,
        date: getEventDate(sortedDates),
        venue: event.venueIds.length > 1 ? 87 : event.venueIds[0],
        venueIds: event.venueIds,
        country: event.country,
        imageUrl: `https://www.more.com${event.imageUrl}`,
        isCarousel: event.isCarousel,
        isPopular: event.isPopular,
        isFeatured: event.isFeatured,
        isRecentlyAdded: event.isRecentlyAdded,
        redirectUrl: event.redirectUrl,
        accessibility: getAccessibility(event),
        hasParking: event.hasParking,
        hasAvailableSeats: !event.isSoldOut,
        tags: event.tags,
      },
    };
    finalEvents.ids = [...finalEvents.ids, event.id];
    (event.tags || []).forEach((tag: string) => (!tagSet.includes(tag) ? (tagSet = [...tagSet, tag]) : null));
  });
  return { finalEvents, tags: tagSet };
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

export const mapCategoriesData = (categories: any[], events: any[]): Entity<VenueEntity> => {
  if (categories.length === 0) {
    return {
      byId: {},
      ids: [],
    };
  }

  const finalCategories = {
    byId: {},
    ids: [] as number[],
  };

  categories.forEach((category) => {
    const categoryEvents = events.filter((event) => event.categoryId === category.id);
    if (categoryEvents.length === 0) return;
    const usedSubCategoryIds = new Set<number>();
    categoryEvents.forEach((event) => {
      event.subCategoryIds?.forEach((id: number) => {
        if (category.subCategories?.includes(id)) {
          usedSubCategoryIds.add(id);
        }
      });
    });
    finalCategories.byId[category.id] = {
      id: category.id,
      name: category.name,
      subCategories: Array.from(usedSubCategoryIds),
      latitude: category.latitude,
      longitude: category.longitude,
    };
    finalCategories.ids.push(category.id);
  });

  finalCategories.byId[100] = {
    id: 100,
    name: 'All events',
    subCategories: finalCategories.ids,
  };

  finalCategories.ids = [100, ...finalCategories.ids];

  return finalCategories;
};

export const mapSubcategoriesData = (subCategories: any[], events: any[]): Entity<VenueEntity> => {
  if (subCategories.length === 0)
    return {
      byId: {},
      ids: [],
    };

  const finalSubcategories = {
    byId: {},
    ids: [],
  };

  subCategories.forEach((subCategory: any) => {
    if (events.some((event) => event.subCategoryIds?.includes(subCategory.id))) {
      finalSubcategories.byId[subCategory.id] = {
        id: subCategory.id,
        name: subCategory.name,
      };
      finalSubcategories.ids.push(subCategory.id);
    }
  });
  return finalSubcategories;
};
