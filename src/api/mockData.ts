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
    {
      id: 201,
      categoryId: 102,
      name: 'Velocity Arena with I Hate Models x 999999999 x Yasmin Gardezi',
      startDate: '01/02/2025',
      endDate: '01/02/2025',
      location: 'TAE KWON DO',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/5C3F2758-C550-442B-96A0-7709AB91EDA6/evg_ihmx999999999_0118_4342.png',
      isCampaign: true,
      isPopular: true,
    },
    {
      id: 202,
      categoryId: 102,
      name: 'Bloody Hawk live στην Αθήνα',
      startDate: '21/06/2025',
      endDate: '21/06/2025',
      location: 'Γήπεδο Γεώργιος Καμάρας',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/1EC90D14-F948-49CE-9F7A-AEDA4630844B/evg_bloodyhawklivestenathena_1306_3132.png',
      isCampaign: false,
      isPopular: false,
    },
    {
      id: 203,
      categoryId: 102,
      name: 'Release Athens 2025 / Avenged Sevenfold',
      startDate: '7/06/2025',
      endDate: '7/06/2025',
      location: 'Πλατεία Νερού, Φάληρο',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/68D82A43-AAA6-4CF1-A545-BD7B3F0276A0/evg_releaseathens2025/avenged_2022_1897.png',
      isCampaign: false,
      isPopular: true,
    },
    {
      id: 204,
      categoryId: 101,
      name: 'ΔΟΝ ΖΟΥΑΝ',
      startDate: '24/01/2025',
      endDate: '02/03/2025',
      location: 'Θέατρο Βεάκη',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/01EF16F8-B78B-412C-8EE0-A40CE7F88C2F/evg_donzouan_1833_1184.png',
      isCampaign: true,
      isPopular: true,
    },
    {
      id: 205,
      categoryId: 101,
      name: 'ΜΑΡΤΥΡΑΣ ΚΑΤΗΓΟΡΙΑΣ 2ος Χρόνος',
      startDate: '24/01/2025',
      endDate: '04/05/2025',
      location: 'Θέατρο Χορν',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/ECB78A0A-761F-4986-B574-DE59CC331407/evg_marturaskategorias_0106_1907.png',
      isCampaign: false,
      isPopular: false,
    },
    {
      id: 206,
      categoryId: 101,
      name: 'ΚΑΡΔΙΑ ΤΟΥ ΣΚΥΛΟΥ 2ος Χρόνος',
      startDate: '24/01/2025',
      endDate: '28/02/2025',
      location: 'Θέατρο Κιβωτός',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/41268A22-9F01-4638-AC92-10FF23D11103/evg_ekardiatouskulou_1214_2100.png',
      isCampaign: false,
      isPopular: true,
    },
    {
      id: 207,
      categoryId: 101,
      name: 'Η ΦΑΛΑΙΝΑ',
      startDate: '24/01/2025',
      endDate: '13/04/2025',
      location: 'Νέος Ακάδημος',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/A511EDDB-48A1-4A00-82E1-7D989A9CDA4F/evg_ephalaina_2018_1907.png',
      isCampaign: true,
    },
    // { id: 202, categoryId: 102, name: 'Rock Concert', location: 'Lisbon', country: 'Portugal' },
    // { id: 203, categoryId: 103, name: 'Salsa Night', location: 'Bucharest', country: 'Romania' },
    // { id: 204, categoryId: 104, name: 'Tech Conference', location: 'Brussels', country: 'Belgium' },
    // { id: 205, categoryId: 105, name: 'Escape the Pharaoh', location: 'Amsterdam', country: 'Netherlands' },
    // { id: 206, categoryId: 106, name: 'Wedding Expo', location: 'Sofia', country: 'Bulgaria' },
    // { id: 207, categoryId: 107, name: 'Art Gallery Visit', location: 'Dubrovnik', country: 'Croatia' },
    { id: 208, categoryId: 108, name: 'Stand-up Comedy Show', location: 'Limassol', country: 'Cyprus' },
    { id: 209, categoryId: 109, name: 'Hiking Trip', location: 'Split', country: 'Croatia' },
    { id: 210, categoryId: 110, name: 'Football Match', location: 'Porto', country: 'Portugal' },
    { id: 211, categoryId: 111, name: 'Premiere Night', location: 'Thessaloniki', country: 'Greece' },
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
        { entities: {}, ids: [] },
      );

      const events = mockData.events.reduce(
        (acc, event) => ({
          entities: { ...acc.entities, [event.id]: event },
          ids: [...acc.ids, event.id],
        }),
        { entities: {}, ids: [] },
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
