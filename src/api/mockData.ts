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
      startDate: '2024-01-27T00:10:22',
      endDate: null,
      location: 'TAE KWON DO',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/5C3F2758-C550-442B-96A0-7709AB91EDA6/evg_ihmx999999999_0118_4342.png',
      isCampaign: true,
      isPopular: true,
      isFeatured: false,
      isRecentlyAdded: true
    },
    {
      id: 202,
      categoryId: 102,
      name: 'Bloody Hawk live στην Αθήνα',
      startDate: '2025-06-21T00:10:22',
      endDate: null,
      location: 'Γήπεδο Γεώργιος Καμάρας',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/1EC90D14-F948-49CE-9F7A-AEDA4630844B/evg_bloodyhawklivestenathena_1306_3132.png',
      isCampaign: false,
      isPopular: false,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 203,
      categoryId: 102,
      name: 'Release Athens 2025 / Avenged Sevenfold',
      startDate: '2025-06-07T00:10:22',
      endDate: null,
      location: 'Πλατεία Νερού, Φάληρο',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/68D82A43-AAA6-4CF1-A545-BD7B3F0276A0/evg_releaseathens2025/avenged_2022_1897.png',
      isCampaign: false,
      isPopular: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 204,
      categoryId: 101,
      name: 'ΔΟΝ ΖΟΥΑΝ',
      startDate: '2025-01-24T00:10:22',
      endDate: '2025-03-02T00:10:22',
      location: 'Θέατρο Βεάκη',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/01EF16F8-B78B-412C-8EE0-A40CE7F88C2F/evg_donzouan_1833_1184.png',
      isCampaign: true,
      isPopular: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 205,
      categoryId: 101,
      name: 'ΜΑΡΤΥΡΑΣ ΚΑΤΗΓΟΡΙΑΣ 2ος Χρόνος',
      startDate: '2025-01-24T00:10:22',
      endDate: '2025-05-04T00:10:22',
      location: 'Θέατρο Χορν',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/ECB78A0A-761F-4986-B574-DE59CC331407/evg_marturaskategorias_0106_1907.png',
      isCampaign: true,
      isPopular: false,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 206,
      categoryId: 101,
      name: 'ΚΑΡΔΙΑ ΤΟΥ ΣΚΥΛΟΥ 2ος Χρόνος',
      startDate: '2025-01-24T00:10:22',
      endDate: '2025-02-28T00:10:22',
      location: 'Θέατρο Κιβωτός',
      country: 'Greece',
      imageUrl:
        'https://www.more.com/getattachment/41268A22-9F01-4638-AC92-10FF23D11103/evg_ekardiatouskulou_1214_2100.png',
      isCampaign: false,
      isPopular: true,
      isFeatured: false,
      isRecentlyAdded: false
    },
    {
      id: 207,
      categoryId: 101,
      name: 'Η ΦΑΛΑΙΝΑ',
      startDate: '2025-01-24T00:10:22',
      endDate: '2025-04-13T00:10:22',
      location: 'Νέος Ακάδημος',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/A511EDDB-48A1-4A00-82E1-7D989A9CDA4F/evg_ephalaina_2018_1907.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 208,
      categoryId: 101,
      name: 'ΦΕΣΤΙΒΑΛ ΑΘΗΝΩΝ ΕΠΙΔΑΥΡΟΥ 2025',
      startDate: '2025-05-28T00:10:22',
      endDate: '2025-08-30T00:10:22',
      location: 'Πολλαπλοί χώροι',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/b8da8605-a3fa-4029-ad45-1ead9f6a6cf1/evg_wm-athe_1343_420.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 209,
      categoryId: 101,
      name: 'Επίδαυρος',
      startDate: '2025-06-27T00:10:22',
      endDate: '2025-08-30T00:10:22',
      location: 'Πολλαπλοί χώροι',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/c772e254-0dfc-46bc-b34c-b649baa2b60c/evg_epidauros2025_1526_420.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 210,
      categoryId: 101,
      name: 'Πειραιώς 260',
      startDate: '2025-06-27T00:10:22',
      endDate: '2025-08-30T00:10:22',
      location: 'Πολλαπλοί χώροι',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/b21122b6-f453-4783-a1c2-6d6fbf7206ee/evg_peiraios2602025_1539_420.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 211,
      categoryId: 101,
      name: 'ΑΝΤΙΓΟΝΗ',
      startDate: '2025-06-28T00:10:22',
      endDate: '2025-08-22T00:10:22',
      location: 'Πολλαπλοί χώροι',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/1025f88a-e81d-44bb-9e7a-236e2d0ddf73/evg_antigone_1802_4016.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 212,
      categoryId: 102,
      name: 'BICEP present CHROMA',
      startDate: '2025-07-11T00:10:22',
      endDate: null,
      location: 'Playground 260',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/0efa8f67-3817-435e-bd49-a0f23a049e4a/evg_biceppresentchroma_1902_3092.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 213,
      categoryId: 102,
      name: 'Helmos Mountain Festival 2025',
      startDate: '2025-06-06T00:10:22',
      endDate: null,
      location: 'Helmos Festival',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/B92FCB9B-8868-4DCE-9BC1-C8C3BEEDE8D2/evg_helmosmountainfestival2025_1140_3104.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 214,
      categoryId: 102,
      name: 'HOOVERPHONIC live in Greece!',
      startDate: '2025-04-16T00:10:22',
      endDate: '2025-04-17T00:10:22',
      location: 'Πολλαπλοί χώροι',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/5C4042D5-7730-4082-B5CF-86306787BC26/evg_hooverphonicliveingreece_1158_2006.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 215,
      categoryId: 102,
      name: 'EJEKT FESTIVAL 2025 | GREEN DAY',
      startDate: '2025-07-06T00:10:22',
      endDate: null,
      location: 'ΟΑΚΑ',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/FAD24F45-03D0-4775-AB1F-D7EBE09D2D0D/evg_ejekt_1600_854.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 216,
      categoryId: 111,
      name: `2001: A Space Odyssey | 2001: Η Οδύσσεια του Διαστήματος, Stanley Kubrick (1968) / Best of '24-'25 @ Cinobo Πατησίων`,
      startDate: '2025-04-09T00:10:22',
      endDate: null,
      location: 'Cinobo Πατησίων',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/c779104d-0c3c-4319-83ec-6c41134fbdab/evg_2001eodusseiatoudiastemat_0207_4285.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 217,
      categoryId: 111,
      name: `The Godfather | Ο Νονός, Francis Ford Coppola (1972) / Best of '24-'25 @ Cinobo Πατησίων`,
      startDate: '2025-04-11T00:10:22',
      endDate: null,
      location: 'Cinobo Πατησίων',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/1cb8b75e-59ba-4e0c-bdc0-5855cbd0302b/evg_thegodfatherononos_1713_4285.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true
    },
    {
      id: 218,
      categoryId: 111,
      name: `Σάουντρακ για ένα Πραξικόπημα (2024)`,
      startDate: '2025-04-09T00:10:22',
      endDate: '2025-04-16T00:10:22',
      location: 'Πολλαπλοί χώροι',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/587d4d05-ac63-41d4-8fa6-3f8b2705acc8/evg_soundtracktoacoupdetat_1454_38.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true,
      redirectUrl: 'tickets/cinemas/soundtrack-to-a-coup-detat'
    },
    {
      id: 219,
      categoryId: 111,
      name: `Niki`,
      startDate: '2025-04-09T00:10:22',
      endDate: '2025-04-16T00:10:22',
      location: 'Πολλαπλοί χώροι',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/2F5AFE87-E265-44FE-BA5F-C116147B35B0/evg_niki_1304_38.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true,
      redirectUrl: 'tickets/cinemas/niki/'
    },
    {
      id: 220,
      categoryId: 111,
      name: `Υπάρχω`,
      startDate: '2025-04-10T00:10:22',
      endDate: '2025-04-16T00:10:22',
      location: 'Δημοτικό κινηματοθέατρο Σινεακ',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/92849EB5-0AF9-4935-8FBA-D06DCF278D28/evg_uparkho_1742_38.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true,
      redirectUrl: 'tickets/cinemas/niki/'
    },
    {
      id: 221,
      categoryId: 111,
      name: `Mickey 17`,
      startDate: '2025-04-12T00:10:22',
      endDate: '2025-04-13T00:10:22',
      location: 'Πολλαπλοί χώροι',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/3B9EB7E8-A59D-4183-B4E0-8F29EE13CAC2/evg_mickey17_1056_38.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true,
      redirectUrl: 'tickets/cinemas/mickey-17/'
    },
    {
      id: 222,
      categoryId: 111,
      name: 'Spirited Away (2001) - Hayao Miyazaki',
      startDate: '2025-05-20T00:10:22',
      endDate: null,
      location: 'Θερινός Κινηματογράφος Απόλλων',
      country: 'Greece',
      imageUrl: 'https://www.more.com/getattachment/86D9C224-537C-4EE7-A506-90867286AC90/evg_spiritedaway2001-hayaomiy_1713_1220.png',
      isCampaign: true,
      isFeatured: true,
      isRecentlyAdded: true,
      redirectUrl: 'tickets/cinemas/cinema/spirited-away-2001-hayao-miyazaki/'
    },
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
