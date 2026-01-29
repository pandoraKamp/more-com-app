import { useT } from '@transifex/react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const govWalletImage = require('../../../assets/images/ticketsgovgr.png');
const govLogoImage = require('../../../assets/images/gov.png');

const GovWalletBanner = () => {
  const t = useT();

  const handleLearnMorePress = () => {
    const url = 'https://tickets.gov.gr/';
    Linking.openURL(url).catch((err) => console.error('Failed to open URL:', err));
  };

  return (
    <>
      <View style={styles.bannerContainer}>
        <View style={styles.row}>
          <View style={{ height: 24, width: 24, justifyContent: 'center' }}>
            <MoreIcons name={'warning-sign'} color={Theme.colors.orange[500]} size={20} />
          </View>
          <Spacer spacing={4} horizontal />
          <Text style={styles.semiboldText}>{t('Ticket verification')}</Text>
        </View>
        <Spacer spacing={4} />
        <Text style={styles.normalText}>
          {t('To access the stadium, each ticket must be verified through the ')}
          <Text style={styles.semiboldText}>{t('gov.gr wallet')}</Text>
          {t(
            'app. Open the app, scan the QR code or enter the ticket code manually. When arriving at the stadium, you’ll need to scan the barcode directly through the ',
          )}
          <Text style={styles.semiboldText}>{t('gov.gr wallet ')}</Text>
          {t('app.')}
        </Text>
        <Spacer spacing={8} />
        <Pressable style={styles.buttonStyle} onPress={handleLearnMorePress}>
          {({ pressed }) => (
            <Text style={[styles.label, pressed && styles.labelPressed]} numberOfLines={1}>
              {t('Learn more')}
            </Text>
          )}
        </Pressable>
        <Spacer spacing={10} />
        <FastImage source={govWalletImage} style={{ width: 170, height: 140, alignSelf: 'center' }} />
        <FastImage source={govLogoImage} style={{ width: 60, height: 16, alignSelf: 'center', top: -16 }} />
      </View>
      <Spacer spacing={24} />
    </>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    paddingTop: 8,
    paddingLeft: 8,
    paddingRight: 12,
    marginHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: Theme.colors.white,
    borderColor: Theme.colors.orange[500],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    flex: 1,
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  buttonStyle: {
    alignSelf: 'flex-start',
  },
  label: {
    color: Theme.colors.purple[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  labelPressed: {
    color: Theme.colors.purple[900],
  },
});

export default GovWalletBanner;
