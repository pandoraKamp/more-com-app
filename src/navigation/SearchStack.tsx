import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FormProvider, useForm } from 'react-hook-form';

import SearchLandingScreen from '@screens/Search/SearchLandingScreen';
import SearchScreen from '@screens/Search/SearchScreen';
import ExploreScreen from '@screens/Search/ExploreScreen';
import MapScreen from '@screens/Search/MapScreen';
import EventDetailsScreen from '@screens/Home/EventDetailsScreen';

import { SORTING_VALUES } from '../constants/search';

const Stack = createNativeStackNavigator();

const SearchStack = () => {
  const methods = useForm({
    defaultValues: {
      range: { startDate: null, endDate: null },
      selectedChipId: null,
      selectedAreas: [],
      selectedVenueIds: [],
      selectedNearMe: false,
      userCoords: { altitude: null, latitude: null },
      selectedAccessibility: [],
      hasSelectedParking: null,
      hasSelectedSeats: null,
      sorting: SORTING_VALUES.DEFAULT,
      selectedTags: []
    },
  });

  return (
    <FormProvider {...methods}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="Search"
          component={SearchLandingScreen}
          options={{
            animation: Platform.OS === 'android' ? 'none' : 'fade',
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
            animation: Platform.OS === 'android' ? 'none' : 'fade',
          }}
        />
        <Stack.Screen
          name="MapScreen"
          component={MapScreen}
          options={{
            animation: 'fade',
          }}
        />
        <Stack.Screen
          name="EventDetails"
          component={EventDetailsScreen}
          options={{
            animation: 'fade',
          }}
        />
      </Stack.Navigator>
    </FormProvider>
  );
};

export default SearchStack;
