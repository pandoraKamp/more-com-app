import { Image, StyleSheet, Text, View } from 'react-native';

import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';

import { Theme } from '@theme';

const errorImage = require('../../../assets/images/errorImage_3d.png');

const Error = ({
  title,
  subtitle,
  label,
  onPressTryAgain,
}: {
  label: string;
  title: string;
  subtitle: string;
  onPressTryAgain: () => void;
}) => {
  const OFFSET = 32;
  const BUTTON_HEIGHT = 40;
  const BUTTON_SPACING = 24;
  const tabBarHeight = useBottomTabBarHeight();

  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        marginBottom: tabBarHeight + OFFSET + BUTTON_HEIGHT + BUTTON_SPACING,
      }}
    >
      <View style={styles.subContainer}>
        <Image source={errorImage} style={styles.image} resizeMode="contain" />
        <Spacer spacing={8} />
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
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
    lineHeight: 18,
  },
  subtitle: {
    color: Theme.colors.grey[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default Error;
