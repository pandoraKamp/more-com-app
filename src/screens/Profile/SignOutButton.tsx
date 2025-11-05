import React, { forwardRef, useCallback, useState } from 'react';
import { TouchableOpacity, StyleSheet, Text, View, Platform } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import CookieManager from '@react-native-cookies/cookies';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore, useEventStore, useNotificationsStore, useOrdersStore, useUserStore } from '@store';
import { deleteFcmToken } from '@api';

import Spacer from '@components/Spacer';
import ButtonPair from '@components/buttons/ButtonPair';
import LoaderOverlay from '@components/LoaderOverlay';

import { Theme } from '@theme';

type SignOutButtonProps = {
  isLoading: boolean;
  onDismiss: () => void;
  onPress: () => void;
};

const SignOutButton = forwardRef<ActionSheetRef, SignOutButtonProps>((props, ref) => {
  const t = useT();
  const queryClient = useQueryClient();
  const { user, resetUserStore } = useUserStore();
  const { logout } = useAuthStore();
  const { resetFavourites } = useEventStore();
  const { fcmToken, setNotificationId } = useNotificationsStore();
  const { clearUserData } = useOrdersStore();
  const { isLoading, onDismiss, onPress } = props;
  const [isLogginOut, setIsLoggingOut] = useState(false);
  const { mutate: deleteNotificationToken } = useMutation({
    mutationFn: deleteFcmToken,
    onSuccess: (result: any) => {
      console.log('FCM token deleted successfully', result);
    },
    onError: () => {},
  });

  const onSignOut = useCallback(async () => {
    // Dismiss the modal first
    setIsLoggingOut(true);
    onDismiss();

    if (user?.id) {
      deleteNotificationToken({ userId: user.id, fcmToken: fcmToken });
    }

    // Logout FIRST to set isAuthenticated = false and prevent any queries from triggering
    await logout();

    // Clear cookies to prevent stale cookies
    try {
      await CookieManager.clearAll(true);
    } catch (e) {
      console.log('Error clearing cookies:', e);
    }

    // Clear React Query cache to prevent stale user data
    queryClient.clear();

    // Then clear all other state
    resetUserStore();
    setNotificationId(undefined);
    resetFavourites();
    clearUserData();
    setIsLoggingOut(false);
    // Delete FCM token from backend
  }, [onDismiss, logout, resetUserStore, setNotificationId, resetFavourites, clearUserData, queryClient, user, fcmToken, deleteNotificationToken]);

  return isLoading || !user ? (
    <SkeletonContent
      containerStyle={{ paddingTop: 16 }}
      isLoading={true}
      boneColor={Theme.colors.grey[600]}
      layout={[{ key: 'button', width: 112, height: 24 }]}
    />
  ) : (
    <View>
      <TouchableOpacity onPress={onPress}>
        <View style={styles.textContainer}>
          <Text style={styles.text}>{t('Sign out')}</Text>
        </View>
      </TouchableOpacity>
      <ActionSheet
        ref={ref}
        gestureEnabled
        indicatorStyle={styles.indicator}
        onClose={onDismiss}
        containerStyle={styles.container}
      >
        <Spacer spacing={16} />
        <Text style={styles.title}>{t('Sign out')}</Text>
        <Spacer spacing={24} />
        <Text style={styles.subtitle}>{t('Are you sure you want to sign out?')}</Text>
        <Spacer spacing={24} />
        <ButtonPair
          secondaryLabel={t('Cancel')}
          primaryLabel={t('Yes')}
          onSecondaryPress={onDismiss}
          onPrimaryPress={onSignOut}
          horizontal
        />
        <Spacer spacing={Platform.OS === 'android' ? 32 : 48} />
      </ActionSheet>
      <LoaderOverlay visible={isLogginOut} />
    </View>
  );
});

const styles = StyleSheet.create({
  textContainer: {
    padding: 16,
  },
  text: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    lineHeight: 16,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
  },
  container: { paddingHorizontal: 16 },
  indicator: {
    marginTop: 16,
    width: 48,
    height: 4,
    backgroundColor: Theme.colors.darkBlue[200],
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.black,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
  },
});

export default SignOutButton;
