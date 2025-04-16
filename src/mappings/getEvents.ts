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
        langitude: venue.langitude,
        longitude: venue.longitude,
        city: venue.city,
        area: venue.area,
      },
    };
    finalVenues.ids = [...finalVenues.ids, venue.id];
  });
  return finalVenues;
};

export const mapCategoriesData = (categories: any[]): Entity<VenueEntity> => {
  if (categories.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalCategories = {
    byId: {
      100: {
        id: 100,
        name: 'All events',
        subCategories: [101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111],
      },
    },
    ids: [100],
  };

  categories.map((category: any) => {
    finalCategories.byId = {
      ...finalCategories.byId,
      [category.id]: {
        id: category.id,
        name: category.name,
        subCategories: category.subCategories,
        langitude: category.langitude,
        longitude: category.longitude,
      },
    };
    finalCategories.ids = [...finalCategories.ids, category.id];
  });
  return finalCategories;
};

export const mapSubcategoriesData = (subCategories: any[]): Entity<VenueEntity> => {
  if (subCategories.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalSubcategories = {
    byId: {},
    ids: [],
  };

  subCategories.map((subCategory: any) => {
    finalSubcategories.byId = {
      ...finalSubcategories.byId,
      [subCategory.id]: {
        id: subCategory.id,
        name: subCategory.name,
      },
    };
    finalSubcategories.ids = [...finalSubcategories.ids, subCategory.id];
  });
  return finalSubcategories;
};
