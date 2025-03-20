import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import Header from './components/Header';
import ProfileButton from './components/ProfileButton';
import Spacer from '@components/Spacer';
import { useNavigation } from '@react-navigation/native';
import { Theme } from '@theme';

const GeneralSettings = () => {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container}>
      <Header title={'App information'} canGoBack={true} />
      <Text style={styles.sectionTitle}>App Settings</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={'Language'} onPress={() => navigation.navigate('SelectLanguage')} />
        <Spacer spacing={24} />
        <ProfileButton title={'Notification Settings'} onPress={() => {}} />
      </View>
      <Spacer spacing={24} />
      <Text style={styles.sectionTitle}>Legal</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={'Terms of use'} onPress={() => navigation.navigate('Terms')} />
        <Spacer spacing={24} />
        <ProfileButton title={'Privacy Settings'} onPress={() => navigation.navigate('PrivacyNotice')} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontFamily: 'AvertaPE-Regular',
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.body2,
    fontWeight: '400',
    color: Theme.colors.darkBlue[900],
  },
  subContainer: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 8 },
});

export default GeneralSettings;
