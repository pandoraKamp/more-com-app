/* eslint-disable react/no-unstable-nested-components */
import React from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { BottomTabBarButtonProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useT } from '@transifex/react';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { useAuth, refreshUserToken } from '@auth';
import { useAuthStore } from '@store';

// Components
import BottomBarBackground from './BottomBarBackground';
import SearchTabBarButton from './SearchTabBarButton';
import InitializationWrapper from './InitializationWrapper';

// Screens
import Profile from '../screens/Profile';

function HomeScreen() {
  const { login, logout } = useAuth();
  const { isAuthenticated } = useAuthStore();

  return (
    <View style={styles.screen}>
      <Text>Home!</Text>
      <Button title="Login" onPress={() => login()} />
      {isAuthenticated && (
        <>
          <Button title="Refresh" onPress={() => refreshUserToken()} />
          <Button title="Revoke" onPress={() => logout()} />
        </>
      )}
    </View>
  );
}

function TicketsScreen() {
  return (
    <View style={styles.screen}>
      <Text>Tickets!</Text>
    </View>
  );
}

function SearchScreen() {
  return (
    <View style={styles.screen}>
      <Text>Search!</Text>
    </View>
  );
}

function FavoritesScreen() {
  return (
    <View style={styles.screen}>
      <Text>Favorites!</Text>
    </View>
  );
}

const Tab = createBottomTabNavigator();

export default function MainNavigator() {
  const t = useT();
  const insets = useSafeAreaInsets();

  return (
    <InitializationWrapper>
      <NavigationContainer>
        <Tab.Navigator
          initialRouteName="Home"
          screenOptions={{
            tabBarHideOnKeyboard: true,
            tabBarStyle: [styles.tabBarContainer],
            tabBarItemStyle: [styles.itemContainer, { marginBottom: -insets.bottom }],
            tabBarActiveTintColor: Theme.colors.purple[500],
            tabBarInactiveTintColor: Theme.colors.darkBlue[900],
            tabBarBackground: () => <BottomBarBackground />,
            tabBarLabel: ({ color, children }) => (
              <Text style={[styles.label, { color }]} allowFontScaling>
                {children}
              </Text>
            ),
            headerShown: false,
          }}
        >
          <Tab.Screen
            name="Home"
            component={HomeScreen}
            options={{
              title: t('Home'),
              tabBarIcon: ({ color }) => <MoreIcons name="home" size={16} color={color} />,
            }}
          />
          <Tab.Screen
            name="Favourites"
            component={FavoritesScreen}
            options={{
              title: t('Favourites'),
              tabBarIcon: ({ color }) => <MoreIcons name="heart" size={16} color={color} />,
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
            name="Tickets"
            component={TicketsScreen}
            options={{
              title: t('Tickets'),
              tabBarIcon: ({ color }) => <MoreIcons name="ticket" size={16} color={color} />,
            }}
          />
          <Tab.Screen
            name="Profile"
            component={Profile}
            options={{
              title: t('Profile'),
              tabBarIcon: ({ color }) => <MoreIcons name="profile" size={16} color={color} />,
            }}
          />
        </Tab.Navigator>
        <View style={[styles.bottomPadding, { height: insets.bottom }]} />
      </NavigationContainer>
    </InitializationWrapper>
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
    backgroundColor: Theme.colors.grey[200],
  },
  itemContainer: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  label: {
    fontFamily: 'AvertaPE-Regular',
    fontSize: 10,
    fontWeight: '600',
  },
  bottomPadding: {
    backgroundColor: 'white',
    bottom: 0,
  },
});
