// Custom map style for Google Maps (Android)

import { Theme } from '@theme';

// This creates a clean, minimal look with your brand colors
export const customMapStyle = [
  // Hide POIs (points of interest like stores, restaurants, etc.)
  {
    featureType: 'poi',
    elementType: 'all',
    stylers: [{ visibility: 'off' }],
  },
  // Hide transit stations
  {
    featureType: 'transit',
    elementType: 'all',
    stylers: [{ visibility: 'off' }],
  },
  // Customize water color (using a light blue/greenBlue theme)
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: Theme.colors.oceanBlue[50] }], 
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: Theme.colors.greenBlue[800]}],
  },
  // Customize parks and natural areas
  {
    featureType: 'landscape.natural',
    elementType: 'geometry',
    stylers: [{ color: Theme.colors.greenBlue[200] }],
  },
  // Customize roads
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: Theme.colors.white }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: Theme.colors.grey[300] }],
  },
  // Customize road labels
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{ color: Theme.colors.grey[900] }],
  },
  // Customize highways
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: Theme.colors.grey[500] }], 
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [{ color: Theme.colors.grey[600] }], 
  },
  // Customize administrative boundaries (like city names)
  {
    featureType: 'administrative',
    elementType: 'labels.text.fill',
    stylers: [{ color:Theme.colors.darkBlue[500] }],
  },
];

// Apple Maps type for iOS
// Apple Maps has limited customization, but you can use 'mutedStandard' for a cleaner look
export type AppleMapType =
  | 'standard'
  | 'mutedStandard'
  | 'satellite'
  | 'hybrid'
  | 'terrain'
  | 'satelliteFlyover'
  | 'hybridFlyover';

export const appleMapType: AppleMapType = 'mutedStandard'; // Or use 'standard' for default iOS look

// Fully desaturated Google Maps style (Android) — used for small map previews
// such as the event details Location section.
export const greyscaleMapStyle = [
  // Strip all colour from every feature
  {
    stylers: [{ saturation: -100 }],
  },
  {
    featureType: 'poi',
    elementType: 'all',
    stylers: [{ visibility: 'off' }],
  },
  {
    featureType: 'transit',
    elementType: 'all',
    stylers: [{ visibility: 'off' }],
  },
  // White streets (all road types, incl. highways) with a subtle grey outline
  {
    featureType: 'road',
    elementType: 'geometry.fill',
    stylers: [{ color: Theme.colors.white }],
  },
];
