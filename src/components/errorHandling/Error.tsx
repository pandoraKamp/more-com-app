import { Image, StyleSheet, Text, View } from 'react-native';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';

const errorImage = require('../../../assets/images/errorImage_3d.png');

const Error = ({ label, onPressTryAgain }: { label: string; onPressTryAgain: () => void }) => {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
      <View style={styles.subContainer}>
        <Image source={errorImage} style={styles.image} resizeMode="contain" />
        <Spacer spacing={8} />
        <Text style={styles.title}>{'Something went wrong. '}</Text>
        <Text style={styles.subtitle}>{'Please try again'}</Text>
        <Spacer spacing={24} />
        <PrimaryButton primaryLabel={label} onPress={onPressTryAgain} fitContent />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  subContainer: {
    width: '100%',
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 84,
    height: 84,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    textAlign: 'center',
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    textAlign: 'center',
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    textAlign: 'center',
  },
});

export default Error;
