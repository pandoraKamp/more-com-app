import dayjs from 'dayjs';

import { Entity, EventEntity, VenueEntity } from '../types/events';
import { sub } from '@shopify/react-native-skia';

const getEventDate = (start: string, end?: string | null): string => {
  if (!end || end === start) {
    return dayjs(start).format('D MMM');
  }
  const startDate = dayjs(start);
  const endDate = dayjs(end);
  const sameMonth = startDate.month() === endDate.month() && startDate.year() === endDate.year();

  if (sameMonth) {
    return `${startDate.format('D')} - ${endDate.format('D MMM')}`;
  }
  return `${startDate.format('D MMM')} - ${endDate.format('D MMM')}`;
};

export const mapEventData = (events: any[]): Entity<EventEntity> => {
  if (events.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalEvents = {
    byId: {},
    ids: [],
  };

  events.map((event: any) => {
    finalEvents.byId = {
      ...finalEvents.byId,

      [event.id]: {
        id: event.id,
        categoryId: event.categoryId,
        subCategoryIds: event.subCategoryIds,
        name: event.name,
        date: getEventDate(event.startDate, event.endDate),
        venue: event.venueIds.length > 1 ? 87 : event.venueIds[0],
        venueIds: event.venueIds,
        country: event.country,
        imageUrl: `https://www.more.com${event.imageUrl}`,
        isCarousel: event.isCarousel,
        isPopular: event.isPopular,
        isFeatured: event.isFeatured,
        isRecentlyAdded: event.isRecentlyAdded,
      },
    };
    finalEvents.ids = [...finalEvents.ids, event.id];
  });
  return finalEvents;
};

export const mapVenueData = (venues: any[]): Entity<VenueEntity> => {
  if (venues.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalVenues = {
    byId: {},
    ids: [],
  };

  venues.map((venue: any) => {
    finalVenues.byId = {
      ...finalVenues.byId,
      [venue.id]: {
        id: venue.id,
        name: venue.name,
        latitude: venue.latitude,
        longitude: venue.longitude,
        city: venue.city,
        area: venue.area,
      },
    };
    finalVenues.ids = [...finalVenues.ids, venue.id];
  });
  return finalVenues;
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
