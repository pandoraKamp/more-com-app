//Libraries
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { Theme } from '@theme';

//store
import { useAuthStore } from '@store';

const Stack = createNativeStackNavigator();

const FavouritesScreen = () => {
  return (
    <View style={styles.screen}>
      <Text>Favourites!</Text>
    </View>
  );
};

export default function FavouritesStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated}>
      <Stack.Screen name="Favourites" component={FavouritesScreen} />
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
