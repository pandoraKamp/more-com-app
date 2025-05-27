//Libraries
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

//store
import { useAuthStore } from '@store';
// screens
import { Theme } from '@theme';

const Stack = createNativeStackNavigator();

const OrdersScreen = () => {
  const tabBarHeight = useBottomTabBarHeight();
  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    return () => Intercom.setLauncherVisibility(Visibility.GONE);
  });

  return (
    <View style={styles.screen}>
      <Text>Orders!</Text>
    </View>
  );
};

export default function OrdersStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated} tabName={"Orders"}>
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
