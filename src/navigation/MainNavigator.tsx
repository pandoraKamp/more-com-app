/* eslint-disable react/no-unstable-nested-components */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { NavigationContainer } from '@react-navigation/native';
import { BottomTabBarButtonProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import BottomBarBackground from './components/BottomBarBackground';
import { Shadow } from 'react-native-shadow-2';

function HomeScreen() {
  return (
    <View style={styles.screen}>
      <Text>Home!</Text>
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

function CentralTabBarButton(props: BottomTabBarButtonProps) {
  return (
    <Pressable onPress={props.onPress}>
      <Shadow
        style={styles.centralBtn}
        containerStyle={{ top: -2 }}
        offset={[0, 3]}
        startColor="rgba(233, 232, 236, 0.4)"
        distance={4}
      >
        <Ionicons name="search" size={16} color="black" />
      </Shadow>
    </Pressable>
  );
}

export default function MainNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        initialRouteName="Home"
        screenOptions={{
          tabBarHideOnKeyboard: true,
          tabBarStyle: {
            borderWidth: 0,
            shadowColor: 'transparent',
            shadowOpacity: 0,
            borderTopColor: 'transparent',
            height: 74,
            borderTopWidth: 0,
            elevation: 0,
            backgroundColor: '#fff',
          },
          tabBarBackground: () => <BottomBarBackground />,
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarIcon: (_props: { focused: boolean; color: string; size: number }) => (
              <Ionicons name="home" size={15} color="black" />
            ),
          }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          options={{
            tabBarIcon: (_props: { focused: boolean; color: string; size: number }) => (
              <Ionicons name="cog" size={15} color="black" />
            ),
          }}
        />
        <Tab.Screen
          name="Search"
          component={SearchScreen}
          options={{
            tabBarButton: (props: BottomTabBarButtonProps) => <CentralTabBarButton {...props} />,
            tabBarLabel: '',
            tabBarIcon: (_props: { focused: boolean; color: string; size: number }) => (
              <Ionicons name="search" size={15} color="black" />
            ),
          }}
        />
        <Tab.Screen
          name="Favorites"
          component={FavoritesScreen}
          options={{
            tabBarIcon: (_props: { focused: boolean; color: string; size: number }) => (
              <Ionicons name="heart" size={15} color="black" />
            ),
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarIcon: (_props: { focused: boolean; color: string; size: number }) => (
              <Ionicons name="people" size={15} color="black" />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  centralBtn: {
    backgroundColor: '#fff',
    width: 51,
    height: 51,
    borderRadius: 51 / 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});
