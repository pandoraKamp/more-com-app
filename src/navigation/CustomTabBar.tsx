import React from 'react';
import { Portal } from 'react-native-portalize';
import { BottomTabBar } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import SearchTabBarButton from './SearchTabBarButton';
import { Theme } from '@theme';

export default function CustomTabBar(props) {
  const { state, descriptors, navigation } = props;

  // current route/desc
  const currentRoute = state.routes[state.index];
  const currentDesc = descriptors[currentRoute.key] ?? {};

  const styleFromOptions = currentDesc.options?.tabBarStyle;
  const stylesArray = Array.isArray(styleFromOptions) ? styleFromOptions : [styleFromOptions];
  const isHiddenByStyle = stylesArray.some((s) => s && typeof s === 'object' && s.display === 'none');

  const focusedNestedName = getFocusedRouteNameFromRoute(currentDesc.route) ?? currentRoute.name;

  const allowed = new Set([
    'Profile',
    'Home',
    'HomeStack',
    'Search',
    'SearchStack',
    'ExploreScreen',
    'Orders',
    'OrdersStack',
    'Favourites',
    'FavouritesStack',
    'Login',
    'LoginErrorScreen',
  ]);
  const isHiddenByRule = !allowed.has(focusedNestedName);
  const hideFab = isHiddenByStyle || isHiddenByRule;

  const firstKey = state.routes[0].key;
  const { tabBarActiveTintColor, tabBarInactiveTintColor } = descriptors[firstKey]?.options ?? {};
  const activeColor = tabBarActiveTintColor ?? Theme.colors.purple[500];
  const inactiveColor = tabBarInactiveTintColor ?? Theme.colors.darkBlue[900];

  const searchIndex = state.routes.findIndex((r) => r.name === 'SearchStack');
  const searchRoute = searchIndex >= 0 ? state.routes[searchIndex] : undefined;
  const isSearchActive = state.index === searchIndex;

  const onPressSearch = () => {
    if (!searchRoute) return;
    const event = navigation.emit({
      type: 'tabPress',
      target: searchRoute.key,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      navigation.navigate('SearchStack', { screen: 'Search' });
    }
  };

  // support long-press listeners too
  const onLongPressSearch = () => {
    if (!searchRoute) return;
    navigation.emit({
      type: 'tabLongPress',
      target: searchRoute.key,
    });
  };

  return (
    <>
      <BottomTabBar {...props} />
      {!hideFab && (
        <Portal>
          <SearchTabBarButton
            onPress={onPressSearch}
            onLongPress={onLongPressSearch}
            active={isSearchActive}
            activeColor={activeColor}
            inactiveColor={inactiveColor}
          />
        </Portal>
      )}
    </>
  );
}
