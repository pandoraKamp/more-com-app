import { SafeAreaView } from 'react-native-safe-area-context';
import { Image, StyleSheet, Text, View } from 'react-native';

import Header from '../components/Header';

import { StatusType } from '@types';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { PrimaryButton } from '@components/buttons';

type PasswordSuccessProps = {
  status: typeof StatusType;
};

const successImage = require('../../../../assets/images/success.png');
const errorImage = require('../../../../assets/images/error.png');

const PasswordSuccess = (props: PasswordSuccessProps) => {
  const { navigation, route } = props;
  const { status } = route?.params;
  console.log('status', status);
  const UI = {
    [StatusType.SUCCESS]: {
      svg: successImage,
      title: 'Congratulations!',
      subtitle: 'You have successfully changed your password.',
    },
    [StatusType.ERROR]: {
      svg: errorImage,
      title: 'Oops!',
      subtitle: 'Something went wrong. Try again to change your password.',
    },
  };

  return (
    <SafeAreaView style={{ paddingHorizontal: 25, alignItems: 'center', flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
      <Header title="" canGoBack={true} />
      <Spacer spacing={100} />
      <Image source={UI[status].svg} style={{ width: 236, height: 200 }} resizeMode="contain" />
      <Spacer spacing={30} />
      <Text style={styles.title}>{UI[status].title}</Text>
      <Spacer spacing={20} />
      <Text style={styles.subtitle}>{UI[status].subtitle}</Text>
      <View style={{ position: 'absolute', bottom: 40, width: '100%' }}>
        <PrimaryButton
          primaryLabel="Back to home"
          onPress={() => navigation.navigate('Profile')}
          />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  title: {
    fontSize: Theme.fonts.fontSize.h5,
    fontWeight: Theme.fonts.fontWeight.semibold,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.grey[700],
    textAlign: 'center',
    width: 238
  },
});

export default PasswordSuccess;
