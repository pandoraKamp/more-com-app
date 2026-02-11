import { StyleSheet, Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';
import { useRef, useState } from 'react';
import { ActionSheetRef } from 'react-native-actions-sheet';
import CookieManager from '@react-native-cookies/cookies';

import { deleteUser } from '@api';
import { useAuthStore, useEventStore, useNotificationsStore, useOrdersStore, useUserStore } from '@store';

import Header from '../Header';
import Spacer from '@components/Spacer';
import Container from '@components/Container';
import SecondaryButton from '@components/buttons/SecondaryButton';
import DeleteAccount from './DeleteAccountConfirmation';

import { Theme } from '@theme';
import { ProfileToastTypes } from '../../../constants/toast';
import { getToastConfig } from '@components/toasts/toastConfig';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import LoaderOverlay from '@components/LoaderOverlay';

const DeleteScreen = ({ navigation }) => {
  const t = useT();
  const toastConfig = getToastConfig(t);
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const [showLoader, setShowLoader] = useState(false);
  const queryClient = useQueryClient();
  const { logout } = useAuthStore();
  const { resetUserStore } = useUserStore();
  const { resetFavourites } = useEventStore();
  const { setNotificationId } = useNotificationsStore();
  const { clearUserData } = useOrdersStore();

  const { mutate: deleteMoreUser, isPending: isLoading } = useMutation({
    mutationFn: deleteUser,
    onSuccess: async () => {
      setShowLoader(true);

      // Logout FIRST to set isAuthenticated = false
      await logout();

      // Clear cookies to prevent stale cookies
      try {
        await CookieManager.clearAll(true);
      } catch (e) {
        console.log('Error clearing cookies:', e);
      }

      // Clear React Query cache to prevent stale user data
      queryClient.clear();

      // Clear all user-related state
      resetUserStore();
      setNotificationId(undefined);
      resetFavourites();
      clearUserData();
      onDismiss();
      setShowLoader(false);
    },
    onError: (error) => {
      onDismiss();
      Toast.show(ProfileToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  const onDismiss = () => {
    actionSheetRef.current?.hide();
  };

  const onDeleteAccount = () => actionSheetRef.current?.show();

  const onConfirmDelete = () => {
    deleteMoreUser();
  };

  return (
    <Container>
      <Header title={t('Delete account')} canGoBack={true} />
      <Text style={styles.text}>
        {t(`We'll deactivate your account first, and then within 30 days, your info will be deleted from our ticketing and marketing systems.

For legal reasons, we still keep some of your data after your account is deleted. Check out our privacy policy for more on what stays and why. If you're looking to have all of your data removed, get in touch.`)}
      </Text>
      <Spacer spacing={8} />
      <View style={{ alignSelf: 'flex-start', marginLeft: -16 }}>
        <SecondaryButton label={t('Delete account')} onPress={onDeleteAccount} />
      </View>
      <DeleteAccount ref={actionSheetRef} onDismiss={onDismiss} onConfirm={onConfirmDelete} isLoading={isLoading} />
      <Toast config={toastConfig} />
      <LoaderOverlay visible={showLoader} />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.grey[300],
  },
  text: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 18,
  },
  subContainer: { justifyContent: 'space-between', flex: 1 },
});

export default DeleteScreen;
