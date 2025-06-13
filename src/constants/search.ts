import { Theme } from '@theme';

export const GREECE_COORDS = {
  latitude: 37.9838,
  longitude: 23.7275,
  latitudeDelta: 1,
  longitudeDelta: 1,
};

export const CATEGORY_TILE_IMAGES = {
  100: require('../../assets/images/100.png'),
  101: require('../../assets/images/101.png'),
  102: require('../../assets/images/102.png'),
  103: require('../../assets/images/103.png'),
  104: require('../../assets/images/104.png'),
  105: require('../../assets/images/105.png'),
  106: require('../../assets/images/106.png'),
  107: require('../../assets/images/107.png'),
  108: require('../../assets/images/108.png'),
  109: require('../../assets/images/109.png'),
  110: require('../../assets/images/110.png'),
  111: require('../../assets/images/111.png'),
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
  NEW: 'New',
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
