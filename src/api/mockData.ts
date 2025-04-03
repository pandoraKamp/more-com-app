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

export const response = {
  Pagination: {
    SeasonTicketsCount: 1,
    TotalOrderCount: 18,
    CurrentPage: 1,
  },
  Entertainment: [
    {
      orderId: '8735033840',
      title: 'EJEKT FESTIVAL 2024 | MANESKIN',
      orderDetailsPath: '/order-details/d404a3a2-4e1a-47fa-b158-f1f5604497cd/',
      eventDate: '23/07/2024 16:00',
      orderStatus: 'CO',
      venue: 'OAKA - P5, Μαρούσι',
      numberOfTickets: 1,
      numberOfProducts: 0,
      featuredImage: 'https://www.more.com/getattachment/AB31EAEB-4A64-494D-83E3-4DD1A31E08BB',
      isSeasonTicket: true,
      dateCreated: 'N/A',
    },
  ],
  Ferry: [
    {
      orderId: '1382345757',
      outbountDeparturePort: 'PIR',
      inboundDeparturePort: '',
      outboundArrivalPort: 'AEG',
      inboundArrivalPort: '',
      outboundDepartureName: 'Piraeus',
      inboundDepartureName: '',
      outboundArrivalName: 'Aegina',
      inboundArrivalName: '',
      outboundDepartureDate: '12/09/2024 08:00',
      inboundDepartureDate: '',
      numberOfPassengers: 1,
      numberOfVehicles: 2,
      outboundCompanyName: 'Aegean Flying Dolphins',
      outboundCompanyCode: 'AGD',
      inboundCompanyName: '',
      inboundCompanyCode: '',
      orderHistoryPath: '/order-history/?g=ca222686-5c18-4214-8ef2-6ba059ad34a2',
      isCancelled: false,
      dateCreated: 'N/A',
    },
    {
      orderId: '7523707750',
      outbountDeparturePort: 'PIR',
      inboundDeparturePort: 'AEG',
      outboundArrivalPort: 'AEG',
      inboundArrivalPort: 'PIR',
      outboundDepartureName: 'Piraeus',
      inboundDepartureName: 'Aegina',
      outboundArrivalName: 'Aegina',
      inboundArrivalName: 'Piraeus',
      outboundDepartureDate: '27/02/2025 06:30',
      inboundDepartureDate: '02/03/2025 09:50',
      numberOfPassengers: 2,
      numberOfVehicles: 0,
      outboundCompanyName: 'Blue Star Ferries',
      outboundCompanyCode: 'ATC',
      inboundCompanyName: 'Blue Star Ferries',
      inboundCompanyCode: 'ATC',
      orderHistoryPath: '/order-history/?g=3d699808-f138-4d7a-b78e-32874ec728c2',
      isCancelled: true,
      dateCreated: '10/12/2024 11:05',
    },
  ],
};

export const pastResponse = {
  Pagination: {
    SeasonTicketsCount: 0,
    TotalOrderCount: 3,
    CurrentPage: 1,
  },
  Entertainment: [
    {
      orderId: '3501581155',
      title: 'ROCKWAVE NIGHTS | PAN PAN',
      orderDetailsPath: '/order-details/76eed567-e6da-4baa-ba88-a7ad8e242bf2',
      eventDate: '2024-07-14T19:30:00',
      orderStatus: 'CO',
      venue: 'Δημοτικό Θέατρο Λυκαβηττού, Αθήνα',
      numberOfTickets: 1,
      numberOfProducts: 0,
      featuredImage: 'https://www.more.com/getattachment/6A5CD921-47CD-4A1A-8043-65904B8AFFE3',
      isSeasonTicket: false,
      dateCreated: '2024-06-27T00:10:22',
    },
    {
      orderId: '8277805247',
      title: 'ΒΑΤΡΑΧΙΑ του Αριστοφάνη περιοδεία',
      orderDetailsPath: '/order-details/16649e16-5d8e-4bd7-8f33-f6f7037910e5',
      eventDate: '2023-09-16T21:00:00',
      orderStatus: 'CO',
      venue: 'Δημοτικό θέατρο Ηλιούπολης «Δημήτρης Κιντής», Ηλιούπολη',
      numberOfTickets: 2,
      numberOfProducts: 0,
      featuredImage: 'https://www.more.com/getattachment/C26B0F4C-6FAE-4C12-AEDA-4B3874CBC460',
      isSeasonTicket: false,
      dateCreated: '2023-09-10T21:12:02',
    },
  ],
  Ferry: [],
};

export const generatePaginatedResponse = (currentPage) => {
  const ITEMS_PER_PAGE = 8;
  const startId = currentPage * 1000; // Unique ID range per page

  const newEntertainmentOrders = Array.from({ length: 6 }, (_, index) => ({
    orderId: `${startId + index}`,
    title: `Entertainment Order ${startId + index}`,
    orderDetailsPath: `/order-details/${startId + index}/`,
    eventDate: `2024-07-${10 + index}T19:30:00`,
    orderStatus: 'CO',
    venue: `Entertainment Venue ${startId + index}`,
    numberOfTickets: Math.floor(Math.random() * 3) + 1,
    numberOfProducts: 0,
    featuredImage: `https://www.example.com/entertainment_image${index}.jpg`,
    isSeasonTicket: false,
    dateCreated: `2024-06-${5 + index}T00:10:22`,
  }));

  const newFerryOrders = Array.from({ length: 2 }, (_, index) => ({
    orderId: `${startId + 500 + index}`,
    outbountDeparturePort: 'PIR',
    inboundDeparturePort: '',
    outboundArrivalPort: 'AEG',
    inboundArrivalPort: '',
    outboundDepartureName: 'Piraeus',
    inboundDepartureName: '',
    outboundArrivalName: 'Aegina',
    inboundArrivalName: '',
    outboundDepartureDate: `2024-09-${index + 1} 08:00`,
    inboundDepartureDate: '',
    numberOfPassengers: Math.floor(Math.random() * 3) + 1,
    numberOfVehicles: Math.floor(Math.random() * 2),
    outboundCompanyName: 'Aegean Flying Dolphins',
    outboundCompanyCode: 'AGD',
    inboundCompanyName: '',
    inboundCompanyCode: '',
    orderHistoryPath: `/order-history/?g=${startId + 500 + index}`,
    isCancelled: false,
    dateCreated: `2024-06-${index + 1}T10:05:00`,
  }));

  return {
    Pagination: {
      SeasonTicketsCount: 1,
      TotalOrderCount: 18,
      CurrentPage: currentPage + 1,
    },
    Entertainment: newEntertainmentOrders,
    Ferry: newFerryOrders,
  };
};
