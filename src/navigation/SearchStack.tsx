import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FormProvider, useForm } from 'react-hook-form';

import SearchLandingScreen from '@screens/Search/SearchLandingScreen';
import SearchScreen from '@screens/Search/SearchScreen';
import ExploreScreen from '@screens/Search/ExploreScreen';
import MapScreen from '@screens/Search/MapScreen';

const Stack = createNativeStackNavigator();

const SearchStack = () => {
  const methods = useForm({
    defaultValues: {
      range: { startDate: undefined, endDate: undefined },
      selectedChipId: undefined,
    },
  });

  return (
    <FormProvider {...methods}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Search" component={SearchLandingScreen} />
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
            animation: 'fade',
          }}
        />
        <Stack.Screen
          name="MapScreen"
          component={MapScreen}
          options={{
            animation: 'fade',
          }}
        />
      </Stack.Navigator>
    </FormProvider>
  );
};

export default SearchStack;
