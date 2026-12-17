import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FormProvider, useForm } from 'react-hook-form';

import HomeScreen from '../screens/Home/HomeScreen';
import EventDetailsScreen, { getEventDetailsId } from '../screens/Details/EventDetailsScreen';
import WebPageScreen from '@screens/WebPage/WebPageScreen';
import ReservationScreen from '@screens/Reservation/ReservationScreen';
import SmartCheckoutScreen from '@screens/SmartCheckout/SmartCheckoutScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';
import Notifications from '@screens/Profile/Settings/NotificationsScreen';
import NotificationDetailsScreen from '@screens/Profile/Settings/NotificationDetailsScreen';
import ExploreScreen from '@screens/Search/ExploreScreen';
import MapScreen from '@screens/Search/MapScreen';
import FiltersScreen from '@screens/Search/FiltersScreen';
import LocationSearchScreen from '@screens/Search/LocationSearchScreen';
import RegionScreen from '@screens/Search/RegionScreen';
import VenueScreen from '@screens/Search/VenueScreen';
import SearchScreen from '@screens/Search/SearchScreen';
import EventMediaScreen from '@screens/Details/components/EventMediaScreen';
import EventDatesScreen from '@screens/NativeBooking/EventDatesScreen';
import EventDatesVenueScreen from '@screens/NativeBooking/EventDatesVenueScreen';
import EventDatesCitiesScreen from '@screens/NativeBooking/EventDatesCitiesScreen';
import EventDatesLocationSearchScreen from '@screens/NativeBooking/EventDatesLocationSearchScreen';
import EventDatesFilterScreen from '@screens/NativeBooking/EventDatesFilterScreen';
import SectionPickerScreen from '@screens/NativeBooking/SectionPickerScreen';
import TwoLevelSeatScreen from '@screens/NativeBooking/TwoLevelSeatScreen';
import QueueScreen from '@screens/NativeBooking/QueueScreen';

import { PROFILE_ROUTES, RESERVATION_ROUTES, HOME_ROUTES, COMMON_ROUTES, SEARCH_ROUTES, NATIVE_BOOKING_ROUTES } from '../constants/routes';
import { SORTING_VALUES } from '../constants/search';

const Stack = createNativeStackNavigator();

const HomeStack = () => {
  const methods = useForm({
    defaultValues: {
      range: { startDate: null, endDate: null },
      selectedChipId: null,
      selectedAreas: [],
      selectedVenueIds: [],
      selectedNearMe: false,
      userCoords: { altitude: null, latitude: null },
      selectedAccessibility: {
        hasWheelchair: false,
        hasRestroom: false,
        hasRamps: false,
        hasEmergencyExits: false,
        hasElevator: false,
        hasParking: false,
        hasHearingAid: false,
        hasVisualAid: false,
        hasCompanion: false,
        hasServiceDogsAllowed: false,
        hasSubtitles: false,
      },
      hasSelectedParking: null,
      hasSelectedSeats: null,
      sorting: SORTING_VALUES.POPULARITY,
      selectedTags: [],
    },
  });

  return (
    <FormProvider {...methods}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name={HOME_ROUTES.HOME} component={HomeScreen} options={{ animation: 'none' }} />
        <Stack.Screen
          name={COMMON_ROUTES.EVENT_DETAILS}
          component={EventDetailsScreen}
          getId={getEventDetailsId}
          options={{ animation: 'none' }}
        />
        <Stack.Screen name={COMMON_ROUTES.WEB_PAGE} component={WebPageScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={RESERVATION_ROUTES.RESERVATION} component={ReservationScreen} options={{ animation: 'none', gestureEnabled: false  }} />
        <Stack.Screen name={RESERVATION_ROUTES.SMART_CHECKOUT} component={SmartCheckoutScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={COMMON_ROUTES.ORDER_DETAILS} component={OrderDetailsScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.NOTIFICATIONS} component={Notifications} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.NOTIFICATION_DETAILS} component={NotificationDetailsScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={SEARCH_ROUTES.EXPLORE_SCREEN} component={ExploreScreen} options={{ animation: 'none', gestureEnabled: false }} />
        <Stack.Screen name={SEARCH_ROUTES.MAP_SCREEN} component={MapScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={SEARCH_ROUTES.FILTERS_SCREEN} component={FiltersScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={SEARCH_ROUTES.LOCATION_SEARCH} component={LocationSearchScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={SEARCH_ROUTES.REGION_SCREEN} component={RegionScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={SEARCH_ROUTES.VENUE_SCREEN} component={VenueScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={SEARCH_ROUTES.SEARCH_SCREEN} component={SearchScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={COMMON_ROUTES.EVENT_MEDIA} component={EventMediaScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES} component={EventDatesScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.SECTION_PICKER} component={SectionPickerScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.TWO_LEVEL_SEAT} component={TwoLevelSeatScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.QUEUE} component={QueueScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_VENUES} component={EventDatesVenueScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_CITIES} component={EventDatesCitiesScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_LOCATION_SEARCH} component={EventDatesLocationSearchScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_FILTER} component={EventDatesFilterScreen} options={{ animation: 'none' }} />
      </Stack.Navigator>
    </FormProvider>
  );
};

export default HomeStack;