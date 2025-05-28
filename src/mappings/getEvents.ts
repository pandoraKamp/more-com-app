import dayjs, { Dayjs } from 'dayjs';

import { Entity, EventEntity, VenueEntity } from '../types/events';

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
        redirectUrl: venue.redirectUrl,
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
