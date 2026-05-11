import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FormProvider, useForm } from 'react-hook-form';
import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';

import SearchScreen from '@screens/Search/SearchScreen';
import ExploreScreen from '@screens/Search/ExploreScreen';
import MapScreen from '@screens/Search/MapScreen';
import EventDetailsScreen from '@screens/Home/EventDetailsScreen';
import ReservationScreen from '@screens/Reservation/ReservationScreen';
import SmartCheckoutScreen from '@screens/SmartCheckout/SmartCheckoutScreen';
import SearchScreenHOC from '@screens/Search/SearchScreenHOC';
import FiltersScreen from '@screens/Search/FiltersScreen';
import LocationSearchScreen from '@screens/Search/LocationSearchScreen';
import RegionScreen from '@screens/Search/RegionScreen';
import VenueScreen from '@screens/Search/VenueScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';

import { SORTING_VALUES } from '../constants/search';
import { RESERVATION_ROUTES } from '../constants/routes';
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

      // Only reset navigation to root when SearchStack tab is pressed
      if (data?.routeName === 'SearchStack') {
        const state = navigation.getState();
        const searchRoute = state.routes.find((r: any) => r.name === 'SearchStack');

        if (searchRoute?.state && searchRoute.state.index !== 0) {
          navigation.reset({
            index: 0,
            routes: [{ name: 'SearchStack' as never }],
          });
        }
      }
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
        }}
      >
        <Stack.Screen
          name="Search"
          component={SearchScreenHOC}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="SearchScreen"
          component={SearchScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="ExploreScreen"
          component={ExploreScreen}
          options={{
            animation: 'none',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="MapScreen"
          component={MapScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="EventDetails"
          component={EventDetailsScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen name={RESERVATION_ROUTES.RESERVATION} component={ReservationScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={RESERVATION_ROUTES.SMART_CHECKOUT} component={SmartCheckoutScreen} options={{ animation: 'none' }} />
        <Stack.Screen name="OrderDetailsScreen" component={OrderDetailsScreen} options={{ animation: 'none' }} />
        <Stack.Screen
          name="FiltersScreen"
          component={FiltersScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="LocationSearchScreen"
          component={LocationSearchScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="RegionScreen"
          component={RegionScreen}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="VenueScreen"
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
