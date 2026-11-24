import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { IconButton } from '@components/buttons';
import { useAuthStore } from '@store';

import { Theme } from '@theme';
import { ORDERS_ROUTES, TAB_ROUTES, HOME_ROUTES } from '../../constants/routes';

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

    if (canGoBackResult) {
      navigation.goBack();
    } else if (isAuthenticated) {
      // For authenticated users without navigation history (e.g., deeplink with killed app),
      // navigate to Orders screen using popToTop + navigate pattern for reliable Tab navigation
      navigation.reset({
        index: 0,
        routes: [
          {
            name: ORDERS_ROUTES.ORDERS,
          },
        ],
      });
    } else {
      // For unauthenticated users, navigate to Home tab since Orders screen requires auth
      navigation.navigate(TAB_ROUTES.HOME_STACK as any, { screen: HOME_ROUTES.HOME });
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
      {rightIconOnPress ? (
        <IconButton name={rightIcon ?? 'export'} size={26} color={Theme.colors.darkBlue[900]} onPress={rightIconOnPress} />
      ) : (
        <View style={styles.iconPlaceholder} />
      )}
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
  // Keeps the title centred when there is no right icon: the row is space-between
  iconPlaceholder: {
    width: 26,
    height: 26,
  },
});

export default OrderDetailsHeader;
