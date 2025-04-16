import { createNativeStackNavigator } from '@react-navigation/native-stack';

import SearchLandingScreen from '@screens/Search/SearchLandingScreen';
import SearchScreen from '@screens/Search/SearchScreen';
import ExploreScreen from '@screens/Search/ExploreScreen';

const Stack = createNativeStackNavigator();

const SearchStack = () => {
  return (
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
    </Stack.Navigator>
  );
};

export default SearchStack;
