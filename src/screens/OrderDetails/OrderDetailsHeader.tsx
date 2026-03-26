import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { IconButton } from '@components/buttons';
import { useAuthStore } from '@store';

import { Theme } from '@theme';

const OrderDetailsHeader = ({
  title,
  canGoBack = true,
  rightIcon,
  isLoading,
  rightIconOnPress,
}: {
  title?: string;
  canGoBack?: boolean;
  isLoading: boolean;
  rightIcon?: string;
  rightIconOnPress?: () => void;
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const handleBackPress = () => {
    // Check if we can actually go back (handles deeplink with killed app scenario)
    const canGoBackResult = navigation.canGoBack();
    console.log('🔙 handleBackPress - canGoBack:', canGoBackResult, 'isAuthenticated:', isAuthenticated);

    if (canGoBackResult) {
      navigation.goBack();
    } else if (isAuthenticated) {
      // For authenticated users without navigation history (e.g., deeplink with killed app),
      // navigate to Orders screen using popToTop + navigate pattern for reliable Tab navigation
      console.log('🔙 Navigating to OrdersStack > Orders');
      navigation.reset({
        index: 0,
        routes: [
          {
            name: 'Orders',
          },
        ],
      });
    } else {
      // For unauthenticated users, navigate to Home tab since Orders screen requires auth
      console.log('🔙 Navigating to Home (unauthenticated)');
      navigation.navigate('HomeStack' as any, { screen: 'Home' });
    }
  };

  if (isLoading || !title) {
    return (
      <View style={styles.container}>
        <IconButton
          name={'chevron-left'}
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={handleBackPress}
        />
        <SkeletonContent
          containerStyle={[{ left: 0 }]}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'switch', width: 176, height: 16, borderRadius: 4 }]}
        />
        <View />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {canGoBack ? (
        <IconButton
          name={'chevron-left'}
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={handleBackPress}
        />
      ) : null}
      <Text style={styles.title} numberOfLines={1}>
        {title ?? ''}
      </Text>
      <IconButton
        name={rightIcon ?? 'export'}
        size={24}
        color={Theme.colors.darkBlue[900]}
        onPress={rightIconOnPress}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    maxWidth: '70%',
  },
});

export default OrderDetailsHeader;
