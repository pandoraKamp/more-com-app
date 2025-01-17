const mockData = {
  categories: [
    { id: 101, name: 'Theatre', hashtag: '#more_theatre' },
    { id: 102, name: 'Music', hashtag: '#more_music' },
    { id: 103, name: 'Dance', hashtag: '#more_dance' },
    { id: 104, name: 'Seminars', hashtag: '#more_seminars' },
    { id: 105, name: 'Escape rooms', hashtag: '#more_escape' },
    { id: 106, name: 'Occasions', hashtag: '#more_occasions' },
    { id: 107, name: 'Museums', hashtag: '#more_museums' },
    { id: 108, name: 'Stand up', hashtag: '#more_stand_up' },
    { id: 109, name: 'Trips', hashtag: '#more_trips' },
    { id: 110, name: 'Sports', hashtag: '#more_sports' },
    { id: 111, name: 'Cinema', hashtag: '#more_cinema' },
  ],
  events: [
    { id: 201, categoryId: 101, name: 'Shakespeare Play', location: 'Berlin' },
    { id: 202, categoryId: 102, name: 'Rock Concert', location: 'Munich' },
    { id: 203, categoryId: 103, name: 'Salsa Night', location: 'Hamburg' },
    { id: 204, categoryId: 104, name: 'Tech Conference', location: 'Stuttgart' },
    { id: 205, categoryId: 105, name: 'Escape the Pharaoh', location: 'Cologne' },
    { id: 206, categoryId: 106, name: 'Wedding Expo', location: 'Frankfurt' },
    { id: 207, categoryId: 107, name: 'Art Gallery Visit', location: 'Dresden' },
    { id: 208, categoryId: 108, name: 'Stand-up Comedy Show', location: 'Berlin' },
    { id: 209, categoryId: 109, name: 'Hiking Trip', location: 'Bavarian Alps' },
    { id: 210, categoryId: 110, name: 'Football Match', location: 'Leipzig' },
    { id: 211, categoryId: 111, name: 'Premiere Night', location: 'Berlin' },
  ],
};

export const fetchCategories = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(mockData.categories);
    }, 1000); 
  });
};

export const fetchEventsByCategory = (categoryId: number) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(mockData.events.filter((event) => event.categoryId === categoryId));
    }, 1000); 
  });
};

export const fetchNormalizedData = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const categories = mockData.categories.reduce(
        (acc, category) => ({
          entities: { ...acc.entities, [category.id]: category },
          ids: [...acc.ids, category.id],
        }),
        { entities: {}, ids: [] }
      );

      const events = mockData.events.reduce(
        (acc, event) => ({
          entities: { ...acc.entities, [event.id]: event },
          ids: [...acc.ids, event.id],
        }),
        { entities: {}, ids: [] }
      );

      const categoryEventMapping = mockData.categories.reduce((acc, category) => {
        return { ...acc, [category.id]: [] };
      }, {});

      const updatedCategoryEventMapping = mockData.events.reduce((acc, event) => {
        return {
          ...acc,
          [event.categoryId]: [...(acc[event.categoryId] || []), event.id],
        };
      }, categoryEventMapping);

      // Add "All events" category
      const allEventsCategory = {
        id: 999,
        name: 'All events',
        hashtag: '#more_events',
      };

      const updatedCategories = {
        entities: { ...categories.entities, [allEventsCategory.id]: allEventsCategory },
        ids: [allEventsCategory.id, ...categories.ids],
      };

      const finalCategoryEventMapping = {
        ...updatedCategoryEventMapping,
        [allEventsCategory.id]: events.ids,
      };

      resolve({
        categories: updatedCategories,
        events,
        categoryEventMapping: finalCategoryEventMapping,
      });
    }, 1000);
  });
};

