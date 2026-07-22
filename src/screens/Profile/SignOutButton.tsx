import React, { forwardRef, useCallback, useState } from 'react';
import { TouchableOpacity, StyleSheet, Text, View } from 'react-native';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import CookieManager from '@react-native-cookies/cookies';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthStore, useEventStore, useNotificationsStore, useOrdersStore, useUserStore } from '@store';
import { deleteFcmToken } from '@api';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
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

  const onSignOut = useCallback(async () => {
    setIsLoggingOut(true);
    onDismiss();

    if (user?.id && fcmToken) {
      try {
        await deleteFcmToken({ userId: user.id, fcmToken: fcmToken });
      } catch (_) {}
    }

    await logout();

    try {
      await CookieManager.clearAll(true);
    } catch (e) {
      console.log('Error clearing cookies:', e);
    }

    queryClient.clear();
    resetUserStore();
    setNotificationId(undefined);
    resetFavourites();
    clearUserData();
    setIsLoggingOut(false);
  }, [onDismiss, logout, resetUserStore, setNotificationId, resetFavourites, clearUserData, queryClient, user, fcmToken]);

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
        <Text style={styles.text}>{t('Sign out')}</Text>
      </TouchableOpacity>
      <BottomSheet ref={ref} title={t('Sign out')} onClose={onDismiss}>
        <Spacer spacing={16} />
        <Text style={styles.subtitle}>{t('Are you sure you want to sign out?')}</Text>
        <Spacer spacing={32} />
        <ButtonPair
          secondaryLabel={t('Cancel')}
          primaryLabel={t('Yes')}
          onSecondaryPress={onDismiss}
          onPrimaryPress={onSignOut}
          horizontal
        />
      </BottomSheet>
      <LoaderOverlay visible={isLogginOut} />
    </View>
  );
});

const styles = StyleSheet.create({
  text: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    lineHeight: 16,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
  },
});

export default SignOutButton;
