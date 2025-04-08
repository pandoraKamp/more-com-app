/* eslint-disable react/no-unstable-nested-components */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarButtonProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useT } from '@transifex/react';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';

// Components
import BottomBarBackground from './BottomBarBackground';
import SearchTabBarButton from './SearchTabBarButton';

// Screens
import SearchScreen from '../screens/Search/SearchScreenHOC';
import LoginPromptScreen from '@screens/LoginPromptScreen';
import ProfileStack from './ProfileStack';
import OrdersStack from './OrdersStack';
import FavouritesStack from './FavouritesStack';
import HomeScreen from '@screens/Home/HomeScreen';

// Constants
import { PROFILE_ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator();

export const AuthenticatedNavigator = ({ isAuthenticated, children }) => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? children : <Stack.Screen name="Login" component={LoginPromptScreen} />}
    </Stack.Navigator>
  );
};

const Tab = createBottomTabNavigator();

export default function MainNavigator() {
  const t = useT();
  const insets = useSafeAreaInsets();

  const tabBarVisibility = (route) => {
    const routeName = getFocusedRouteNameFromRoute(route) ?? 'Home';
    if (
      routeName === 'Profile' ||
      routeName === 'Home' ||
      routeName === 'Search' ||
      routeName === 'Orders' ||
      routeName === 'Favourites' ||
      routeName === 'Login'
    ) {
      return {};
    }
    return { display: 'none' };
  };

  return (
    <NavigationContainer>
      <Tab.Navigator
        initialRouteName="Home"
        screenOptions={({ route }) => ({
          tabBarHideOnKeyboard: true,
          tabBarStyle: [styles.tabBarContainer, tabBarVisibility(route)],
          tabBarItemStyle: [styles.itemContainer, { paddingBottom: -insets.bottom }],
          tabBarActiveTintColor: Theme.colors.purple[500],
          tabBarInactiveTintColor: Theme.colors.darkBlue[900],
          tabBarBackground: () => <BottomBarBackground />,
          tabBarLabel: ({ color, children }) => (
            <Text style={[styles.label, { color }]} allowFontScaling>
              {children}
            </Text>
          ),
          headerShown: false,
        })}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            title: t('Home'),
            tabBarIcon: ({ color }) => <MoreIcons name="home" size={15} color={color} />,
          }}
        />
        <Tab.Screen
          name="Favourites"
          component={FavouritesStack}
          options={{
            title: t('Favourites'),
            tabBarIcon: ({ color }) => <MoreIcons name="heart" size={15} color={color} />,
          }}
        />
        <Tab.Screen
          name="Search"
          component={SearchScreen}
          options={({ navigation }) => ({
            tabBarButton: (props: BottomTabBarButtonProps) => (
              <SearchTabBarButton
                {...props}
                active={navigation.isFocused()}
                activeColor={Theme.colors.purple[500]}
                inactiveColor={Theme.colors.darkBlue[900]}
              />
            ),
          })}
        />
        <Tab.Screen
          name="OrdersStack"
          component={OrdersStack}
          options={{
            title: t('Orders'),
            tabBarIcon: ({ color }) => <MoreIcons name="ticket" size={15} color={color} />,
          }}
        />
        <Tab.Screen
          name="ProfileStack"
          component={ProfileStack}
          options={{
            title: t('Account'),
            tabBarIcon: ({ color }) => <MoreIcons name="profile" size={15} color={color} />,
          }}
          listeners={({ navigation }) => ({
            tabPress: () => {
              navigation.navigate('ProfileStack', { screen: PROFILE_ROUTES.PROFILE });
            },
          })}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.grey[200],
  },
  tabBarContainer: {
    borderWidth: 0,
    shadowColor: 'transparent',
    shadowOpacity: 0,
    borderTopColor: 'transparent',
    height: 82,
    borderTopWidth: 0,
    elevation: 0,
    position: 'absolute',
    backgroundColor: 'transparent',
  },
  itemContainer: {
    marginTop: 17,
    height: 40,
  },
  label: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false
  },
  bottomPadding: {
    backgroundColor: 'white',
    bottom: 0,
  },
});
