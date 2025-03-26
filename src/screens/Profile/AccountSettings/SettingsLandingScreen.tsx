import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '@store';

import Header from '../components/Header';
import Spacer from '@components/Spacer';
import ProfileButton from '../components/ProfileButton';
import DeleteAccount from './DeleteAccount';
import Container from '@components/Container';

import { Theme } from '@theme';

const SettingsLandingScreen = ({ navigation }) => {
  const { isExternalAccount } = useAuthStore();
  const actionSheetRef = useRef<ActionSheetRef>(null);

  const onDismiss = () => {
    actionSheetRef.current?.hide();
  };

  const onDeleteAccount = () => actionSheetRef.current?.show();

  return (
    <Container>
      <Header title="Account Settings" canGoBack={true} />
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        {!isExternalAccount ? (
          <>
            <ProfileButton title={'Change password'} onPress={() => navigation.navigate('ChangePassword')} />
            <Spacer spacing={24} />
          </>
        ) : null}
        <ProfileButton title={'Delete account'} onPress={onDeleteAccount} />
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
