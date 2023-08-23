/* eslint-disable react/no-unstable-nested-components */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { NavigationContainer } from '@react-navigation/native';
import { BottomTabBarButtonProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Path, Svg } from 'react-native-svg';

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
    <Pressable onPress={props.onPress} style={styles.centralBtn}>
      <Ionicons name="search" size={16} color="black" />
    </Pressable>
  );
}

function TabBarBackground() {
  return (
    <Svg width="100%" height={74} style={styles.tabBarBg}>
      <Path
        d="M195.5 41C213.173 41 227.5 26.6731 227.5 9C227.5 4.4406 230.779 0 235.339 0H382C386.418 0 390 3.58172 390 8V66C390 70.4183 386.418 74 382 74H8C3.58172 74 0 70.4183 0 66V8C0 3.58172 3.58172 0 8 0H155.661C160.221 0 163.5 4.4406 163.5 9C163.5 26.6731 177.827 41 195.5 41Z"
        fill="white"
      />
    </Svg>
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
            backgroundColor: '#f2f2f2',
            borderWidth: 0,
          },
          tabBarBackground: () => <TabBarBackground />,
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
  tabBarBg: {
    shadowColor: '#E9E8EC',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  centralBtn: {
    backgroundColor: 'white',
    top: -18,
    width: 51,
    height: 51,
    borderRadius: 51 / 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#E9E8EC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f2f2f2',
  },
});
