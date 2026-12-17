import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FormProvider, useForm } from 'react-hook-form';
import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';

import SearchScreen from '@screens/Search/SearchScreen';
import ExploreScreen from '@screens/Search/ExploreScreen';
import MapScreen from '@screens/Search/MapScreen';
import EventDetailsScreen, { getEventDetailsId } from '@screens/Details/EventDetailsScreen';
import WebPageScreen from '@screens/WebPage/WebPageScreen';
import EventMediaScreen from '@screens/Details/components/EventMediaScreen';
import ReservationScreen from '@screens/Reservation/ReservationScreen';
import LinkOrderScreen from '@screens/LinkOrder/LinkOrderScreen';
import SmartCheckoutScreen from '@screens/SmartCheckout/SmartCheckoutScreen';
import SearchScreenHOC from '@screens/Search/SearchScreenHOC';
import FiltersScreen from '@screens/Search/FiltersScreen';
import LocationSearchScreen from '@screens/Search/LocationSearchScreen';
import RegionScreen from '@screens/Search/RegionScreen';
import VenueScreen from '@screens/Search/VenueScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';
import EventDatesScreen from '@screens/NativeBooking/EventDatesScreen';
import EventDatesVenueScreen from '@screens/NativeBooking/EventDatesVenueScreen';
import EventDatesCitiesScreen from '@screens/NativeBooking/EventDatesCitiesScreen';
import EventDatesLocationSearchScreen from '@screens/NativeBooking/EventDatesLocationSearchScreen';
import EventDatesFilterScreen from '@screens/NativeBooking/EventDatesFilterScreen';
import SectionPickerScreen from '@screens/NativeBooking/SectionPickerScreen';
import TwoLevelSeatScreen from '@screens/NativeBooking/TwoLevelSeatScreen';
import QueueScreen from '@screens/NativeBooking/QueueScreen';

import { SORTING_VALUES } from '../constants/search';
import { RESERVATION_ROUTES, SEARCH_ROUTES, COMMON_ROUTES, NATIVE_BOOKING_ROUTES, LINK_ORDER_ROUTES } from '../constants/routes';
import { useEventStore } from '@store';
import { navigationEvents, NAVIGATION_EVENTS } from './navigationEvents';

const Stack = createNativeStackNavigator();

const SearchStack = () => {
  const navigation = useNavigation();
  const resetFilters = useEventStore((state) => state.resetFilters);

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

  // Listen for global tab press events
  useEffect(() => {
    const handleGlobalTabPress = (data: any) => {
      // Reset filters on ANY tab press
      methods.reset();

      // Get fresh reference from store
      resetFilters();

      // Navigation reset to root is now handled by the tab press listener in MainNavigator,
      // which properly resets only the SearchStack's inner state while preserving all tabs.
    };

    const unsubscribe = navigationEvents.on(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, handleGlobalTabPress);

    return () => {
      unsubscribe();
    };
  }, [navigation, methods]);

  return (
    <FormProvider {...methods}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          freezeOnBlur: true,
        }}
      >
        <Stack.Screen
          name={SEARCH_ROUTES.SEARCH}
          component={SearchScreenHOC}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name={SEARCH_ROUTES.SEARCH_SCREEN}
          component={SearchScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name={SEARCH_ROUTES.EXPLORE_SCREEN}
          component={ExploreScreen}
          options={{
            animation: 'none',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name={SEARCH_ROUTES.MAP_SCREEN}
          component={MapScreen}
          options={{
            animation: 'none',
            freezeOnBlur: false,
          }}
        />
        <Stack.Screen
          name={COMMON_ROUTES.EVENT_DETAILS}
          component={EventDetailsScreen}
          getId={getEventDetailsId}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen name={COMMON_ROUTES.WEB_PAGE} component={WebPageScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={RESERVATION_ROUTES.RESERVATION} component={ReservationScreen} options={{ animation: 'none', gestureEnabled: false  }} />
        <Stack.Screen name={LINK_ORDER_ROUTES.LINK_ORDER} component={LinkOrderScreen} options={{ animation: 'none', gestureEnabled: false }} />
        <Stack.Screen name={RESERVATION_ROUTES.SMART_CHECKOUT} component={SmartCheckoutScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={COMMON_ROUTES.ORDER_DETAILS} component={OrderDetailsScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={COMMON_ROUTES.EVENT_MEDIA} component={EventMediaScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES} component={EventDatesScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.SECTION_PICKER} component={SectionPickerScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.TWO_LEVEL_SEAT} component={TwoLevelSeatScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.QUEUE} component={QueueScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_VENUES} component={EventDatesVenueScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_CITIES} component={EventDatesCitiesScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_LOCATION_SEARCH} component={EventDatesLocationSearchScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_FILTER} component={EventDatesFilterScreen} options={{ animation: 'none' }} />
        <Stack.Screen
          name={SEARCH_ROUTES.FILTERS_SCREEN}
          component={FiltersScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name={SEARCH_ROUTES.LOCATION_SEARCH}
          component={LocationSearchScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name={SEARCH_ROUTES.REGION_SCREEN}
          component={RegionScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name={SEARCH_ROUTES.VENUE_SCREEN}
          component={VenueScreen}
          options={{
            animation: 'none',
          }}
        />
      </Stack.Navigator>
    </FormProvider>
  );
};

export default SearchStack;
