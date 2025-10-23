import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';

import { useAuthStore } from '@store';

import Header from '../Header';
import Spacer from '@components/Spacer';
import ProfileButton from '../ProfileButton';
import DeleteAccount from './DeleteAccount';
import Container from '@components/Container';
import { getToastConfig } from '@components/toasts/toastConfig';

import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../../constants/routes';
import { ProfileToastTypes } from '../../../constants/toast';
import { StatusType } from '@types';

const SettingsLandingScreen = ({ navigation, route }) => {
  const t = useT();
  const { status } = route.params || {};
  const { isExternalAccount } = useAuthStore();
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const toastConfig = getToastConfig(t);

  useEffect(() => {
    if (status) {
      if (status === StatusType.SUCCESS) {
        Toast.show(ProfileToastTypes[StatusType.SUCCESS]);
      } else if (status === StatusType.ERROR) {
        Toast.show(ProfileToastTypes[StatusType.ERROR]);
      }
    }
  }, [status]);

  const onDismiss = () => {
    actionSheetRef.current?.hide();
  };

  const onDeleteAccount = () => actionSheetRef.current?.show();

  return (
    <Container>
      <Header title={t('Account Settings')} canGoBack={true} />
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        {!isExternalAccount ? (
          <>
            <ProfileButton
              title={t('Change password')}
              onPress={() => navigation.navigate(PROFILE_ROUTES.CHANGE_PASSWORD)}
            />
            <Spacer spacing={24} />
          </>
        ) : null}
        <ProfileButton title={t('Delete account')} onPress={onDeleteAccount} />
      </View>
      <DeleteAccount ref={actionSheetRef} onDismiss={onDismiss} />
      <Toast config={toastConfig} />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  subContainer: { backgroundColor: Theme.colors.white, padding: 16, borderRadius: 8 },
});

export default SettingsLandingScreen;
