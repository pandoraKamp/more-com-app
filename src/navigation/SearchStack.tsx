import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FormProvider, useForm, useFormContext } from 'react-hook-form';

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
  const { setSelectedKeyWord, setSelectedTags, setSelectedCity, setSelectedSubCategoryIds } = useEventStore();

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
      selectedTags: [],
    },
  });

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', () => {
      console.log('EDWWWWWWWW');
      methods.reset();
      setSelectedKeyWord(null);
      setSelectedTags([]);
      setSelectedCity(null);
      setSelectedSubCategoryIds([]);
    });
    return unsubscribe;
  }, [navigation]);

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
