/* eslint-disable react/no-unstable-nested-components */
import React, { useEffect } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useT } from '@transifex/react';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { navigationEvents, NAVIGATION_EVENTS } from './navigationEvents';
import { useAuthStore, useEventStore } from '@store';
import { safeNavigate } from '../helpers/safeNavigation';
import { logUserAction } from '../helpers/breadcrumbs';

// Screens
import LoginPromptScreen from '@screens/LoginPromptScreen';
import FavouritesStack from './FavouritesStack';
import OrdersStack from './OrdersStack';
import ProfileStack from './ProfileStack';
import SearchStack from './SearchStack';
import SelectLanguage from '@screens/Profile/Settings/SelectLanguage';
import NotificationSettings from '@screens/Profile/Settings/NotificationSettings';
import HomeStack from './HomeStack';
import Notifications from '@screens/Profile/Settings/NotificationsScreen';
import SelectCountry from '@screens/Profile/Settings/SelectCountry';
import HelpCenter from '@screens/Profile/Support/HelpCenter';
import NotificationDetailsScreen from '@screens/Profile/Settings/NotificationDetailsScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';

//Components
import ProfileBottomNavigationButton from '@screens/Profile/ProfileBottomNavigationButton';

// Constants
import { PROFILE_ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator();

export const AuthenticatedNavigator = ({ isAuthenticated, children, tabName }) => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        // Freeze screens when not focused to prevent ScreenStack.onUpdate crashes
        // This is critical for Samsung devices where aggressive memory management
        // can cause race conditions during screen transitions
        freezeOnBlur: true,
      }}
    >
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
            name={PROFILE_ROUTES.SELECT_LANGUAGE}
            component={SelectLanguage}
            options={{ animation: 'none' }}
          />
          <Stack.Screen
            name={PROFILE_ROUTES.SELECT_COUNTRY}
            component={SelectCountry}
            options={{ animation: 'none' }}
          />
          <Stack.Screen
            name={PROFILE_ROUTES.NOTIFICATION_SETTINGS}
            component={NotificationSettings}
            options={{ animation: 'none' }}
          />
          <Stack.Screen name={PROFILE_ROUTES.NOTIFICATIONS} component={Notifications} options={{ animation: 'none' }} />
          <Stack.Screen
            name={PROFILE_ROUTES.NOTIFICATION_DETAILS}
            component={NotificationDetailsScreen}
            options={{ animation: 'none' }}
          />
          <Stack.Screen name={PROFILE_ROUTES.HELP_CENTER} component={HelpCenter} options={{ animation: 'none' }} />
          <Stack.Screen name={'OrderDetailsScreen'} component={OrderDetailsScreen} options={{ animation: 'none' }} />
        </>
      )}
    </Stack.Navigator>
  );
};

const Tab = createBottomTabNavigator();

export default function MainNavigator() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuthStore();

  // Register listener in MainNavigator so it's always active (SearchStack may not be mounted)
  useEffect(() => {
    const handleGlobalTabPress = (data: any) => {
      // Get resetFilters from store
      const resetFilters = useEventStore.getState().resetFilters;
      resetFilters();
    };
    const unsubscribe = navigationEvents.on(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, handleGlobalTabPress);
    return () => {
      unsubscribe();
    };
  }, []);

  const tabBarVisibility = (route, isAuthenticated) => {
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
      routeName === 'LoginErrorScreen' ||
      (routeName === 'MyProfile' && !isAuthenticated) ||
      (routeName === 'SettingsLandingScreen' && !isAuthenticated)
    ) {
      return {};
    }
    return { display: 'none' as const };
  };

  return (
    <Tab.Navigator
      id="MainTabs"
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        tabBarHideOnKeyboard: true,
        // Freeze inactive screens to prevent ScreenStack.onUpdate crashes on Android
        freezeOnBlur: true,
        tabBarStyle: [
          styles.tabBarContainer,
          tabBarVisibility(route, isAuthenticated),
          { height: Platform.OS === 'ios' ? 88 : 52 + insets.bottom },
        ],
        tabBarItemStyle: styles.itemContainer,
        tabBarActiveTintColor: Theme.colors.purple[500],
        tabBarInactiveTintColor: Theme.colors.grey[700],
        tabBarLabel: ({ color, children }) => (
          <Text style={[styles.label, { color }]} numberOfLines={1} allowFontScaling={false}>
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
          tabBarIcon: ({ color }) => <MoreIcons name="home" size={32} color={color} />,
        }}
        listeners={({ navigation }: any) => ({
          tabPress: (e: any) => {
            // Always prevent default and handle navigation ourselves for consistency
            e.preventDefault();

            // Emit event immediately for responsive feedback
            navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: 'HomeStack' });

            // Defer expensive state inspection and navigation to next animation frame
            // This prevents UI lag by moving the work off the critical render path
            requestAnimationFrame(() => {
              try {
                const state = navigation.getState();
                const homeRoute = state?.routes?.find((r: any) => r.name === 'HomeStack');
                const homeStackRoutes = homeRoute?.state?.routes;
                const hasMultipleScreens = homeStackRoutes && homeStackRoutes.length > 1;

                // Always navigate to ensure tab switches, but reset to Home if needed
                safeNavigate(navigation, 'HomeStack', hasMultipleScreens ? { screen: 'Home' } : undefined, {
                  skipFocusCheck: true,
                });
              } catch (error) {
                console.error('Error in home tab navigation:', error);
                // Fallback: attempt basic navigation
                try {
                  navigation.navigate('HomeStack');
                } catch (fallbackError) {
                  console.error('Fallback navigation failed:', fallbackError);
                }
              }
            });
          },
        })}
      />
      <Tab.Screen
        name="FavouritesStack"
        component={FavouritesStack}
        options={{
          title: t('Favourites'),
          tabBarIcon: ({ color }) => <MoreIcons name="heart1" size={32} color={color} />,
        }}
        listeners={({ navigation, route }: any) => ({
          tabPress: (e: any) => {
            // Emit custom event
            navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: route.name });
          },
        })}
      />
      <Tab.Screen
        name="SearchStack"
        component={SearchStack}
        listeners={({ navigation, route }) => ({
          tabPress: (e) => {
            e.preventDefault();
            safeNavigate(
              navigation,
              'SearchStack',
              {
                screen: 'Search',
              },
              { skipFocusCheck: true },
            );
            navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: route.name });
          },
        })}
        options={{
          title: t('Search'),
          tabBarIcon: ({ color }) => <MoreIcons name="main-search" size={32} color={color} />,
        }}
      />
      <Tab.Screen
        name="OrdersStack"
        component={OrdersStack}
        options={{
          title: t('Orders'),
          tabBarIcon: ({ color }) => <MoreIcons name="ticket" size={32} color={color} />,
        }}
        listeners={({ navigation, route }: any) => ({
          tabPress: (e: any) => {
            // Log Orders tab press for crash monitoring
            logUserAction('Tapped Orders tab', { tab: 'Orders' });

            const state = navigation.getState();
            const ordersRoute = state.routes.find((r: any) => r.name === 'OrdersStack');

            // Check if we're currently NOT on the Orders root screen
            // This handles:
            // 1. Deep links that set OrderDetailsScreen as the only route (cold start)
            // 2. Normal navigation that stacks screens on top of Orders (warm start)
            const ordersStackRoutes = ordersRoute?.state?.routes;

            // Check if Orders screen is not in the stack at all, or if we have nested screens
            const hasOrdersScreen = ordersStackRoutes?.some((r: any) => r.name === 'Orders');
            const hasMultipleScreens = ordersStackRoutes && ordersStackRoutes.length > 1;
            const shouldReset = !hasOrdersScreen || hasMultipleScreens;

            if (shouldReset) {
              e.preventDefault();

              // Navigate to OrdersStack and reset to Orders screen using safe navigation
              safeNavigate(
                navigation,
                'OrdersStack',
                {
                  screen: 'Orders',
                },
                { skipFocusCheck: true },
              );
            }

            navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: route.name });
          },
        })}
      />
      <Tab.Screen
        name="ProfileStack"
        component={ProfileStack}
        options={{
          title: t('Profile'),
          tabBarIcon: ({ color }) => <ProfileBottomNavigationButton color={color} />,
        }}
        listeners={({ navigation }: any) => ({
          tabPress: (e: any) => {
            const state = navigation.getState();
            const profileRoute = state.routes.find((r: any) => r.name === 'ProfileStack');

            // Check if we're currently NOT on the Profile root screen
            // This handles:
            // 1. Deep links that set NotificationDetailsScreen as the only route (cold start)
            // 2. Normal navigation that stacks screens on top of Profile (warm start)
            const profileStackRoutes = profileRoute?.state?.routes;

            // Check if Profile screen is not in the stack at all, or if we have nested screens
            const hasProfileScreen = profileStackRoutes?.some((route: any) => route.name === PROFILE_ROUTES.PROFILE);
            const hasMultipleScreens = profileStackRoutes && profileStackRoutes.length > 1;
            const shouldReset = !hasProfileScreen || hasMultipleScreens;

            if (shouldReset) {
              e.preventDefault();

              // Navigate to ProfileStack and reset to Profile screen using safe navigation
              safeNavigate(
                navigation,
                'ProfileStack',
                {
                  screen: PROFILE_ROUTES.PROFILE,
                },
                { skipFocusCheck: true },
              );
            }

            navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: 'ProfileStack' });
          },
        })}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    borderWidth: 0,
    shadowOpacity: 0,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.grey[300],
    backgroundColor: Theme.colors.white,
  },
  itemContainer: {
    marginTop: 8,
    height: 44,
  },
  label: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.overline,
    includeFontPadding: false,
  },
});
