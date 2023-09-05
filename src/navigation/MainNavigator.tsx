/* eslint-disable react/no-unstable-nested-components */
import React, { useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { BottomTabBarButtonProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import BottomBarBackground from './components/BottomBarBackground';
import SearchTabBarButton from './components/SearchTabBarButton';
import { MoreIcons } from '../components/icons';
import { Theme } from '../theme';
import { AuthorizeResult, authorize, logout } from 'react-native-app-auth';

function HomeScreen() {
  const [authState, setAuthState] = useState<AuthorizeResult>();

  const config = {
    issuer: 'https://preview-login.more.com/',
    clientId: 'interactive.public',
    redirectUrl: 'io.identityserver.demo:/oauthredirect',
    scopes: ['openid', 'profile', 'offline_access'],
    useNonce: false,
  };

  return (
    <View style={styles.screen}>
      <Text>Home!</Text>
      <Button
        title="Login"
        onPress={async () => {
          try {
            const state = await authorize(config);
            console.log(state);
            setAuthState(state);
          } catch (error) {
            console.log(error);
          }
        }}
      />
      {authState && (
        <Button
          title="Logout"
          onPress={async () => {
            try {
              const state = await logout(config, {
                idToken: authState.idToken,
                postLogoutRedirectUrl: config.redirectUrl,
              });

              console.log(state);
              setAuthState(undefined);
            } catch (error) {
              console.log(error);
            }
          }}
        />
      )}
    </View>
  );
}

function SettingsScreen() {
  return (
    <View style={styles.screen}>
      <Text>Settings!</Text>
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

function ProfileScreen() {
  return (
    <View style={styles.screen}>
      <Text>Profile!</Text>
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
  return (
    <NavigationContainer>
      <Tab.Navigator
        initialRouteName="Home"
        screenOptions={{
          tabBarHideOnKeyboard: true,
          tabBarStyle: styles.tabBarContainer,
          tabBarItemStyle: styles.itemContainer,
          tabBarActiveTintColor: Theme.colors.purple[500],
          tabBarInactiveTintColor: Theme.colors.grey[900],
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
            tabBarIcon: ({ color }) => <MoreIcons name="home" size={16} color={color} />,
          }}
        />
        <Tab.Screen
          name="Favourites"
          component={SettingsScreen}
          options={{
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
                inactiveColor={Theme.colors.grey[900]}
              />
            ),
          })}
        />
        <Tab.Screen
          name="Tickets"
          component={FavoritesScreen}
          options={{
            tabBarIcon: ({ color }) => <MoreIcons name="ticket" size={16} color={color} />,
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarIcon: ({ color }) => <MoreIcons name="profile" size={16} color={color} />,
          }}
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
    backgroundColor: Theme.colors.grey[200],
  },
  itemContainer: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
  },
});
