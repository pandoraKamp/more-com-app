//Libraries
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

import { Theme } from '@theme';

//store
import { useAuthStore } from '@store';

const Stack = createNativeStackNavigator();

const FavouritesScreen = () => {
  const tabBarHeight = useBottomTabBarHeight();
  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
  });

  return (
    <View style={styles.screen}>
      <Text>Favourites!</Text>
    </View>
  );
};

export default function FavouritesStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated} tabName="Favourites">
      <Stack.Screen
        name="Favourites"
        component={FavouritesScreen}
        options={{
          animation: 'none',
        }}
      />
    </AuthenticatedNavigator>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.grey[200],
  },
});
