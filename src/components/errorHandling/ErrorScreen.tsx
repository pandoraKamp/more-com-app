import type { ReactNode } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import LottieView from 'lottie-react-native';

const errorImage = require('../../../assets/images/errorImage_3d.png');
const gradient = require('../../../assets/animations/in_app_gradient.json');

const Error = ({
  title,
  subtitle,
  label,
  onPressTryAgain,
  background,
}: {
  label: string;
  title: string;
  subtitle: string;
  onPressTryAgain?: () => void;
  background?: ReactNode;
}) => {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
      {background ?? (
        <LottieView
          source={gradient}
          autoPlay
          loop
          renderMode={Platform.select({ android: 'SOFTWARE' })}
          style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.2 }] }]}
        />
      )}
      <View style={styles.subContainer}>
        <Image source={errorImage} style={styles.image} resizeMode="contain" />
        <Spacer spacing={8} />
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <Spacer spacing={24} />
        {onPressTryAgain ? <PrimaryButton primaryLabel={label} onPress={onPressTryAgain} fitContent /> : null}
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
    width: 358,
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
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    textAlign: 'center',
    paddingBottom: 4,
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
