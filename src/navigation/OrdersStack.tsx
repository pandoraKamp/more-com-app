//Libraries
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

//store
import { useAuthStore } from '@store';
// screens
import { Profile } from '@screens/Profile';
import MyProfile from '@screens/Profile/MyProfile';
import { Theme } from '@theme';

const Stack = createNativeStackNavigator();

const OrdersScreen = () => {
  return (
    <View style={styles.screen}>
      <Text>Orders!</Text>
    </View>
  );
};

export default function OrdersStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated}>
      <Stack.Screen name="Orders" component={OrdersScreen} />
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
