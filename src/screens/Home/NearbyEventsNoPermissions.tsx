import { PrimaryButton } from '@components/buttons';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { Text } from 'react-native-gesture-handler';
import Spacer from '@components/Spacer';
import { useUserStore } from '@store';

const left_blur = require('../../../assets/images/left_blur.png');
const right_blur = require('../../../assets/images/right_blur.png');
const banner = require('../../../assets/images/no_permissions_banner.png');

type NearbyEventsNoPermissionsProps = {
  onRequestPermission: () => void;
};

const NearbyEventsNoPermissions = ({ onRequestPermission }: NearbyEventsNoPermissionsProps) => {
  const t = useT();
  const { fontScale } = useUserStore();

  return (
    <>
      <FastImage source={left_blur} style={styles.leftBlur} resizeMode={FastImage.resizeMode.cover} />
      <FastImage source={right_blur} style={styles.rightBlur} resizeMode={FastImage.resizeMode.cover} />
      <View style={styles.bannerContainer}>
        <View style={styles.subContainer}>
          <Text style={styles.bannerTitle} numberOfLines={2}>
            {t('Discover events near you.')}
          </Text>
          <Spacer spacing={4} />
          <Text style={styles.bannerSubtitle} numberOfLines={fontScale > 1.5 ? 2 : undefined}>
            {t('Turn on location services. Your city has plans for you.')}
          </Text>
          <Spacer spacing={16} />
          <PrimaryButton
            primaryLabel={t('Enable Location')}
            onPress={onRequestPermission}
            fitContent
            containerStyle={styles.bannerButton}
          />
        </View>
        <Spacer spacing={4} horizontal/>
        <FastImage source={banner} style={styles.banner} resizeMode={FastImage.resizeMode.cover} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    marginLeft: 16,
    minHeight: 280,
    flexDirection: 'row',
    alignItems: 'center'
  },
  subContainer: {
    justifyContent: 'center',
    width: 237,
    minHeight: 227,
  },
  bannerTitle: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  bannerSubtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  bannerButton: { alignSelf: 'flex-start', paddingHorizontal: 16 },
  leftBlur: { width: 120, height: 260, left: 0, top: -60, position: 'absolute' },
  rightBlur: { width: 320, height: 380, right: 0, top: -20, position: 'absolute' },
  banner: { width: 239, height: 227, },
});

export default NearbyEventsNoPermissions;
