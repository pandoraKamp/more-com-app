/* eslint-disable react/no-unstable-nested-components */
import React, { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CommonActions, getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useT } from '@transifex/react';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { navigationEvents, NAVIGATION_EVENTS } from './navigationEvents';
import { useAuthStore, useEventStore } from '@store';
import { safeNavigate } from '../helpers/safeNavigation';
import { navigationRef } from '../helpers/navigationTracking';
import { logUserAction } from '../helpers/breadcrumbs';
import useRemoteConfig from '../hooks/useRemoteConfig';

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
import UpdateModal from '@screens/Home/UpdateModal';

// Constants
import { PROFILE_ROUTES, TAB_ROUTES, HOME_ROUTES, ORDERS_ROUTES, FAVOURITES_ROUTES, COMMON_ROUTES, ONBOARDING_ROUTES, SEARCH_ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator();

export const AuthenticatedNavigator = ({ isAuthenticated, children, tabName }) => {
  const prevAuthRef = React.useRef(isAuthenticated);

  // Determine the initial route based on auth state
  // This ensures fresh navigation state when auth changes
  const initialRouteName = isAuthenticated ? getInitialRouteForTab(tabName) : 'Login';

  // Reset navigation state when auth changes by using a key that changes with auth state
  // This forces React Navigation to remount the navigator with fresh state
  const navigatorKey = `${tabName}-${isAuthenticated ? 'auth' : 'guest'}`;

  React.useEffect(() => {
    prevAuthRef.current = isAuthenticated;
  }, [isAuthenticated]);

  return (
    <Stack.Navigator
      key={navigatorKey}
      initialRouteName={initialRouteName}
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
            name={ONBOARDING_ROUTES.LOGIN}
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
          <Stack.Screen name={COMMON_ROUTES.ORDER_DETAILS} component={OrderDetailsScreen} options={{ animation: 'none' }} />
        </>
      )}
    </Stack.Navigator>
  );
};

// Helper to get the initial route for each tab when authenticated
const getInitialRouteForTab = (tabName: string): string => {
  switch (tabName) {
    case 'Orders':
      return ORDERS_ROUTES.ORDERS;
    case 'Favourites':
      return FAVOURITES_ROUTES.FAVOURITES;
    case 'Profile':
      return PROFILE_ROUTES.PROFILE;
    default:
      return ONBOARDING_ROUTES.LOGIN;
  }
};

const Tab = createBottomTabNavigator();

export default function MainNavigator() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuthStore();
  const prevAuthRef = React.useRef(isAuthenticated);
  const { shouldPromptUpdate, isInitialized: isRemoteConfigInitialized, configVersion } = useRemoteConfig();
  const { shouldPrompt } = useMemo(
    () => shouldPromptUpdate(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shouldPromptUpdate, isRemoteConfigInitialized, configVersion],
  );

  // Reset OrdersStack navigation when auth state changes
  // This clears stale OrderDetailsScreen from guest session after login
  useEffect(() => {
    const prevAuth = prevAuthRef.current;
    prevAuthRef.current = isAuthenticated;

    // Only reset if auth state actually changed (not on initial mount)
    if (prevAuth !== isAuthenticated && navigationRef.isReady()) {
      const state = navigationRef.getState();
      if (!state) return;

      // Find the App route (MainNavigator) and then OrdersStack within it
      const appRoute = state.routes.find((r: any) => r.name === 'App');
      const mainTabState = appRoute?.state;
      if (!mainTabState) return;

      const ordersRouteIndex = mainTabState.routes.findIndex((r: any) => r.name === TAB_ROUTES.ORDERS_STACK);
      if (ordersRouteIndex === -1) return;

      // Determine the correct root screen based on new auth state
      const rootScreen = isAuthenticated ? ORDERS_ROUTES.ORDERS : ONBOARDING_ROUTES.LOGIN;

      // Reset the entire navigation state with OrdersStack reset to root screen
      navigationRef.dispatch(
        CommonActions.reset({
          ...state,
          routes: state.routes.map((appR: any) => {
            if (appR.name === 'App' && appR.state) {
              return {
                ...appR,
                state: {
                  ...appR.state,
                  routes: appR.state.routes.map((r: any) => {
                    if (r.name === TAB_ROUTES.ORDERS_STACK) {
                      return {
                        ...r,
                        state: {
                          index: 0,
                          routes: [{ name: rootScreen }],
                        },
                      };
                    }
                    return r;
                  }),
                },
              };
            }
            return appR;
          }),
        }),
      );
    }
  }, [isAuthenticated]);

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
    const routeName = getFocusedRouteNameFromRoute(route) ?? HOME_ROUTES.HOME;
    if (
      routeName === PROFILE_ROUTES.PROFILE ||
      routeName === HOME_ROUTES.HOME ||
      routeName === 'HomeScreen' ||
      routeName === SEARCH_ROUTES.SEARCH ||
      routeName === SEARCH_ROUTES.EXPLORE_SCREEN ||
      routeName === ORDERS_ROUTES.ORDERS ||
      routeName === FAVOURITES_ROUTES.FAVOURITES ||
      routeName === ONBOARDING_ROUTES.LOGIN ||
      routeName === PROFILE_ROUTES.LOGIN_ERROR ||
      (routeName === 'MyProfile' && !isAuthenticated) ||
      (routeName === 'SettingsLandingScreen' && !isAuthenticated)
    ) {
      return {};
    }
    return { display: 'none' as const };
  };

  return (
    <>
      <Tab.Navigator
        id="MainTabs"
        initialRouteName={HOME_ROUTES.HOME}
        screenOptions={({ route }) => ({
          tabBarHideOnKeyboard: true,
          // Freeze inactive screens to prevent ScreenStack.onUpdate crashes on Android
          freezeOnBlur: true,
          tabBarStyle: [
            styles.tabBarContainer,
            tabBarVisibility(route, isAuthenticated),
            { height: Platform.OS === 'ios' ? 88 : 64 + insets.bottom },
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
          name={TAB_ROUTES.HOME_STACK}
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
              navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: TAB_ROUTES.HOME_STACK });

              // Defer expensive state inspection and navigation to next animation frame
              // This prevents UI lag by moving the work off the critical render path
              requestAnimationFrame(() => {
                try {
                  const state = navigation.getState();
                  const homeRoute = state?.routes?.find((r: any) => r.name === TAB_ROUTES.HOME_STACK);
                  const homeStackRoutes = homeRoute?.state?.routes;
                  const hasMultipleScreens = homeStackRoutes && homeStackRoutes.length > 1;

                  // Always navigate to ensure tab switches, but reset to Home if needed
                  safeNavigate(navigation, TAB_ROUTES.HOME_STACK, hasMultipleScreens ? { screen: HOME_ROUTES.HOME } : undefined, {
                    skipFocusCheck: true,
                  });
                } catch (error) {
                  console.error('Error in home tab navigation:', error);
                  // Fallback: attempt basic navigation
                  try {
                    navigation.navigate(TAB_ROUTES.HOME_STACK);
                  } catch (fallbackError) {
                    console.error('Fallback navigation failed:', fallbackError);
                  }
                }
              });
            },
          })}
        />
        <Tab.Screen
          name={TAB_ROUTES.FAVOURITES_STACK}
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
          name={TAB_ROUTES.SEARCH_STACK}
          component={SearchStack}
          listeners={({ navigation, route }) => ({
            tabPress: (e) => {
              e.preventDefault();
              // Reset only the SearchStack's inner state to root while preserving all other tabs.
              // Using safeNavigate (navigate) would push SEARCH on top of any deep-linked screen
              // (e.g. EventDetails), leaving it in the stack and causing it to reappear on
              // subsequent tab presses.
              const state = navigation.getState();
              const searchTabIndex = state.routes.findIndex(
                (r: any) => r.name === TAB_ROUTES.SEARCH_STACK,
              );
              navigation.reset({
                ...state,
                index: searchTabIndex >= 0 ? searchTabIndex : state.index,
                routes: state.routes.map((r: any) =>
                  r.name === TAB_ROUTES.SEARCH_STACK
                    ? { name: TAB_ROUTES.SEARCH_STACK } // omit inner state → resets to initial screen
                    : r,
                ),
              });
              navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: route.name });
            },
          })}
          options={{
            title: t('Search'),
            tabBarIcon: ({ color }) => <MoreIcons name="main-search" size={32} color={color} />,
          }}
        />
        <Tab.Screen
          name={TAB_ROUTES.ORDERS_STACK}
          component={OrdersStack}
          options={{
            title: t('Orders'),
            tabBarIcon: ({ color }) => <MoreIcons name="ticket" size={32} color={color} />,
          }}
          listeners={({ navigation, route }: any) => ({
            tabPress: (e: any) => {
              // Log Orders tab press for crash monitoring
              logUserAction('Tapped Orders tab', { tab: 'Orders' });

              // Get current navigation state
              const state = navigation.getState();
              const ordersRouteIndex = state.routes.findIndex((r: any) => r.name === TAB_ROUTES.ORDERS_STACK);
              const ordersRoute = state.routes[ordersRouteIndex];
              const ordersStackRoutes = ordersRoute?.state?.routes;
              const ordersStackIndex = ordersRoute?.state?.index ?? 0;
              const currentRoute = ordersStackRoutes?.[ordersStackIndex];

              // Determine the correct root screen based on auth state
              const rootScreen = isAuthenticated ? ORDERS_ROUTES.ORDERS : ONBOARDING_ROUTES.LOGIN;

              // Check if we need to reset:
              // 1. No routes in stack yet
              // 2. Multiple screens stacked
              // 3. Current route is not the correct root screen (handles stale state after login/logout)
              const hasCorrectRootScreen = ordersStackRoutes?.some((r: any) => r.name === rootScreen);
              const hasMultipleScreens = ordersStackRoutes && ordersStackRoutes.length > 1;
              const isNotOnRootScreen = currentRoute && currentRoute.name !== rootScreen;
              const shouldReset = !hasCorrectRootScreen || hasMultipleScreens || isNotOnRootScreen;

              if (shouldReset) {
                e.preventDefault();

                // Use CommonActions.reset to properly clear stale navigation state
                // This ensures OrderDetailsScreen from guest session is removed after login
                navigation.dispatch(
                  CommonActions.reset({
                    index: ordersRouteIndex,
                    routes: state.routes.map((r: any, index: number) => {
                      if (index === ordersRouteIndex) {
                        return {
                          ...r,
                          state: {
                            index: 0,
                            routes: [{ name: rootScreen }],
                          },
                        };
                      }
                      return r;
                    }),
                  }),
                );
              }

              navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: route.name });
            },
          })}
        />
        <Tab.Screen
          name={TAB_ROUTES.PROFILE_STACK}
          component={ProfileStack}
          options={{
            title: t('Profile'),
            tabBarIcon: ({ color }) => <ProfileBottomNavigationButton color={color} />,
          }}
          listeners={({ navigation }: any) => ({
            tabPress: (e: any) => {
              const state = navigation.getState();
              const profileRoute = state.routes.find((r: any) => r.name === TAB_ROUTES.PROFILE_STACK);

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
                  TAB_ROUTES.PROFILE_STACK,
                  {
                    screen: PROFILE_ROUTES.PROFILE,
                  },
                  { skipFocusCheck: true },
                );
              }

              navigationEvents.emit(NAVIGATION_EVENTS.GLOBAL_TAB_PRESS, { routeName: TAB_ROUTES.PROFILE_STACK });
            },
          })}
        />
      </Tab.Navigator>
      {shouldPrompt ? <UpdateModal /> : null}
    </>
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
    fontSize: 11,
    includeFontPadding: false,
  },
});
