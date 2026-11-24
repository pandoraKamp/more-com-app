import { Theme } from '@theme';

export const GREECE_COORDS = {
  latitude: 37.9838,
  longitude: 23.7275,
  latitudeDelta: 1,
  longitudeDelta: 1,
};

export const TAGS = [
  'children',
  'christmas',
  'halloween',
  'newShow',
  'offer',
  'streaming',
  'summer',
  'tagfest',
  'cyberweek',
] as const;

export const KEYWORDS = ['kids', 'techno', 'thessaloniki', 'standupcomedy', 'concerts', 'offers', 'christmas'] as const;

export type Keyword = (typeof KEYWORDS)[number];

export const KEYWORD_TITLES: Record<Keyword, string> = {
  kids: 'kids',
  techno: '# Techno & House Parties',
  thessaloniki: 'thessaloniki',
  standupcomedy: '# Stand-up Comedy',
  concerts: 'concerts',
  offers: 'offers',
  christmas: '# Christmas',
};
export type Tag = (typeof TAGS)[number];

export const TAG_TITLES: Record<Tag, string> = {
  children: 'children',
  christmas: 'christmas',
  halloween: 'halloween',
  newShow: 'newShow',
  offer: 'offer',
  streaming: 'streaming',
  summer: 'summer',
  tagfest: 'tagfest',
  cyberweek: 'cyberweek',
};

export const CATEGORIES = [
  'all',
  'theater',
  'music',
  'cinema',
  'sports',
  'happenings',
  'dance',
  'museums',
  'standupcomedy',
  'walk',
  'seminar',
  'happeningsescaperoom',
] as const;

export const HEADER_CATEGORIES = [
  'theater',
  'music',
  'cinema',
  'sports',
  'happenings',
  'dance',
  'museums',
  'standupcomedy',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_TILE_IMAGES: Record<Category, any> = {
  all: require('../../assets/images/all.png'),
  theater: require('../../assets/images/theater.png'),
  music: require('../../assets/images/music.png'),
  dance: require('../../assets/images/dance.png'),
  seminar: require('../../assets/images/seminar.png'),
  happeningsescaperoom: require('../../assets/images/happeningsescaperoom.png'),
  happenings: require('../../assets/images/happenings.png'),
  museums: require('../../assets/images/museums.png'),
  walk: require('../../assets/images/walk.png'),
  standupcomedy: require('../../assets/images/standupcomedy.png'),
  sports: require('../../assets/images/sports.png'),
  cinema: require('../../assets/images/cinema.png'),
};

export const CATEGORY_TILE_TITLES = {
  all: 'All events',
  theater: 'Theatre',
  music: 'Music',
  dance: 'Dance',
  seminar: 'Seminars',
  happeningsescaperoom: 'Escape rooms',
  happenings: 'Happenings',
  museums: 'Museums',
  walk: 'Trips',
  standupcomedy: 'Stand up',
  sports: 'Sports',
  cinema: 'Cinema',
  conference: 'Conference',
  festival: 'Festival',
  show: 'Show',
  subscriptions: 'Subscriptions',
  workshop: 'Workshops',
};

export const ACCESSIBILITY_OPTIONS = {
  WHEELCHAIR: {
    id: 1,
    bit: 1,
    text: 'Wheelchair seating is available​',
  },
  RESTROOM: {
    id: 2,
    bit: 2,
    text: 'Restroom accessibility accommodate',
  },
  RAMPS: {
    id: 3,
    bit: 4,
    text: 'Special ramps for wheelchairs and strollers​',
  },
  EMERGENCY_EXITS: {
    id: 4,
    bit: 8,
    text: 'Accessible Emergency Exits',
  },
  ELEVATOR: {
    id: 5,
    bit: 16,
    text: 'Elevator access for people with disabilities​',
  },
  PARKING: {
    id: 6,
    bit: 32,
    text: 'Parking spaces for Persons with Reduced Mobility (PRM)​',
  },
  HEARING_AID: {
    id: 7,
    bit: 64,
    text: 'Hearing Aid Support',
  },
  VISUAL_AID: {
    id: 8,
    bit: 128,
    text: 'Visual aids Braille​',
  },
  COMPANION: {
    id: 9,
    bit: 256,
    text: 'Carers or companions free of charge​',
  },
  SERVICE_DOGS: {
    id: 10,
    bit: 512,
    text: 'Guided dogs allowed​',
  },
  SUBTITLES: {
    id: 11,
    bit: 1024,
    text: 'Subtitles',
  },
};

export const FORM_FIELDS = {
  RANGE: 'range',
  SELECTED_CHIP_ID: 'selectedChipId',
  SELCTED_AREAS: 'selectedAreas',
  SELECTED_VENUE_IDS: 'selectedVenueIds',
  SELECTED_NEAR_ME: 'selectedNearMe',
  USER_COORDS: 'userCoords',
  SELECTED_ACCESSIBILITY: 'selectedAccessibility',
  HAS_SELECTED_PARKING: 'hasSelectedParking',
  HAS_SELECTED_SEATS: 'hasSelectedSeats',
  SORTING: 'sorting',
  SELECTED_TAGS: 'selectedTags',
};

export const SORTING_VALUES = {
  DEFAULT: 'default',
  // NEW: 'New',
  POPULARITY: 'Popularity',
  DATE: 'Date',
};
export const TAG_COLOR_PAIRS = [
  {
    light: Theme.colors.oceanBlue[50],
    dark: Theme.colors.oceanBlue[500],
  },
  {
    light: Theme.colors.orange[100],
    dark: Theme.colors.orange[500],
  },
  {
    light: Theme.colors.yellow[100],
    dark: Theme.colors.yellow[500],
  },
];

/**
 * TEMPORARY: venue code used while search results / landing venues don't return `eventCode` yet.
 * Remove once the backend adds it.
 */
export const TEST_VENUE_CODE = 'gazarte_-_1ad33f2d-6b7f-4dda-8290-81b382c4bf5d';
