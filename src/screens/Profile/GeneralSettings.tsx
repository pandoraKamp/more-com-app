import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import Header from './components/Header';
import ProfileButton from './components/ProfileButton';
import Spacer from '@components/Spacer';
import { useNavigation } from '@react-navigation/native';
import { Theme } from '@theme';
import Container from '@components/Container';

const GeneralSettings = () => {
  const navigation = useNavigation();

  return (
    <Container>
      <Header title={'App information'} canGoBack={true} />
      <Text style={styles.sectionTitle}>App Settings</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={'Language'} onPress={() => navigation.navigate('SelectLanguage')} />
        <Spacer spacing={24} />
        <ProfileButton title={'Notification Settings'} onPress={() => navigation.navigate('NotificationSettings')} />
      </View>
      <Spacer spacing={24} />
      <Text style={styles.sectionTitle}>Legal</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={'Terms of use'} onPress={() => navigation.navigate('Terms')} />
        <Spacer spacing={24} />
        <ProfileButton title={'Privacy Settings'} onPress={() => navigation.navigate('PrivacyNotice')} />
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionTitle: {
    fontFamily: 'AvertaPE-Regular',
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.body2,
    fontWeight: '400',
    color: Theme.colors.darkBlue[900],
  },
  subContainer: { backgroundColor: Theme.colors.white, padding: 16, borderRadius: 8 },
});

export default GeneralSettings;
