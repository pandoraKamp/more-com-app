/* eslint-disable react/no-unstable-nested-components */
import React from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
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
import LoginPromptScreen from '@screens/LoginPromptScreen';
import FavouritesStack from './FavouritesStack';
import OrdersStack from './OrdersStack';
import ProfileStack from './ProfileStack';
import SearchStack from './SearchStack';
import GeneralSettings from '@screens/Profile/Settings/GeneralSettings';
import SelectLanguage from '@screens/Profile/Settings/SelectLanguage';
import NotificationSettings from '@screens/Profile/Settings/NotificationSettings';
import Terms from '@screens/Profile/Settings/Terms';
import PrivacyNotice from '@screens/Profile/Settings/PrivacyNotice';
import HomeStack from './HomeStack';

//Components
import ProfileBottomNavigationButton from '@screens/Profile/ProfileBottomNavigationButton';

// Constants
import { PROFILE_ROUTES } from '../constants/routes';
import Notifications from '@screens/Profile/Settings/NotificationsScreen';

const Stack = createNativeStackNavigator();

export const AuthenticatedNavigator = ({ isAuthenticated, children, tabName }) => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        children
      ) : (
        <>
          <Stack.Screen
            name="Login"
            children={() => <LoginPromptScreen tabName={tabName} />}
            options={{ animation: 'none' }}
          />
          <Stack.Screen
            name={PROFILE_ROUTES.GENERAL_SETTINGS}
            component={GeneralSettings}
            options={{ animation: 'none' }}
          />
          <Stack.Screen
            name={PROFILE_ROUTES.SELECT_LANGUAGE}
            component={SelectLanguage}
            options={{ animation: 'none' }}
          />
          <Stack.Screen
            name={PROFILE_ROUTES.NOTIFICATION_SETTINGS}
            component={NotificationSettings}
            options={{ animation: 'none' }}
          />
          <Stack.Screen name={PROFILE_ROUTES.TERMS} component={Terms} options={{ animation: 'none' }} />
          <Stack.Screen
            name={PROFILE_ROUTES.PRIVACY_NOTICE}
            component={PrivacyNotice}
            options={{ animation: 'none' }}
          />
          <Stack.Screen name={PROFILE_ROUTES.NOTIFICATIONS} component={Notifications} options={{ animation: 'none' }} />
        </>
      )}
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
      routeName === 'HomeScreen' ||
      routeName === 'Search' ||
      routeName === 'ExploreScreen' ||
      routeName === 'Orders' ||
      routeName === 'Favourites' ||
      routeName === 'Login' ||
      routeName === 'LoginErrorScreen'
    ) {
      return {};
    }
    return { display: 'none' };
  };

  return (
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
        name="HomeStack"
        component={HomeStack}
        options={{
          title: t('Home'),
          tabBarIcon: ({ color }) => <MoreIcons name="home" size={15} color={color} />,
        }}
      />
      <Tab.Screen
        name="FavouritesStack"
        component={FavouritesStack}
        options={{
          title: t('Favourites'),
          tabBarIcon: ({ color }) => <MoreIcons name="heart" size={15} color={color} />,
        }}
      />
      <Tab.Screen
        name="SearchStack"
        component={SearchStack}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('SearchStack', {
              screen: 'Search',
            });
          },
        })}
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
          tabBarIcon: ({ color }) => <ProfileBottomNavigationButton color={color} />,
        }}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('ProfileStack', { screen: PROFILE_ROUTES.PROFILE });
          },
        })}
      />
    </Tab.Navigator>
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
    height: Platform.OS === 'ios' ? 90 : 82,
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
    includeFontPadding: false,
  },
  bottomPadding: {
    backgroundColor: 'white',
    bottom: 0,
  },
});
