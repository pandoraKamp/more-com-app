import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FormProvider, useForm } from 'react-hook-form';

import SearchScreen from '@screens/Search/SearchScreen';
import ExploreScreen from '@screens/Search/ExploreScreen';
import MapScreen from '@screens/Search/MapScreen';
import EventDetailsScreen from '@screens/Home/EventDetailsScreen';
import SearchScreenHOC from '@screens/Search/SearchScreenHOC';

import { SORTING_VALUES } from '../constants/search';
import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useEventStore } from '@store';

const Stack = createNativeStackNavigator();

const SearchStack = () => {
  const navigation = useNavigation();
  const { resetFilters } = useEventStore();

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
      sorting: SORTING_VALUES.DEFAULT,
      selectedTags: [],
    },
  });

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', (e) => {
      methods.reset();
      resetFilters();

      // Reset navigation to root when tab is pressed
      const state = navigation.getState();
      const searchRoute = state.routes.find((r) => r.name === 'SearchStack');

      if (searchRoute?.state && searchRoute.state.index !== 0) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'SearchStack' }],
        });
      }
    });
    return unsubscribe;
  }, [navigation, methods, resetFilters]);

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
            animation: 'fade',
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
      </Stack.Navigator>
    </FormProvider>
  );
};

export default SearchStack;
