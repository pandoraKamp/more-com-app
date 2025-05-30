import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

import { useAuthStore } from '@store';

import Header from '../Header';
import Spacer from '@components/Spacer';
import ProfileButton from '../ProfileButton';
import DeleteAccount from './DeleteAccount';
import Container from '@components/Container';

import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../../constants/routes';

const SettingsLandingScreen = ({ navigation }) => {
  const t = useT();
  const { isExternalAccount } = useAuthStore();
  const actionSheetRef = useRef<ActionSheetRef>(null);

  useEffect(() => {
    Intercom.setLauncherVisibility(Visibility.GONE);
  }, []);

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
