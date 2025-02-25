import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '@store';

import Header from '../components/Header';
import Spacer from '@components/Spacer';
import ProfileButton from '../components/ProfileButton';

const SettingsLandingScreen = ({ navigation }) => {
  const { isExternalAccount } = useAuthStore();
  return (
    <SafeAreaView style={styles.container}>
      <Header title="Account Settings" canGoBack={true}/>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        {!isExternalAccount ? (
          <>
            <ProfileButton title={'Change password'} onPress={() => navigation.navigate('ChangePassword')} />
            <Spacer spacing={24} />
          </>
        ) : null}
        <ProfileButton title={'Delete account'} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  subContainer: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 8 },
});

export default SettingsLandingScreen;
