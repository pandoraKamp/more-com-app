import React, { useState } from 'react';
import { Modal, View, Text, StyleSheet, Image, useWindowDimensions, Platform, Linking } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import useRemoteConfig from '../../hooks/useRemoteConfig';
import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';

const gradientImage = require('../../../assets/images/Gradients.png');
const rocketImage = require('../../../assets/images/Rocket.png');

const IOS_STORE_URL = 'https://apps.apple.com/app/id6465174357';
const ANDROID_STORE_URL = 'https://play.google.com/store/apps/details?id=com.more.morecom';

const UpdateModal = () => {
  const screenWidth = useWindowDimensions().width;
  const { shouldPromptUpdate } = useRemoteConfig();
  const { isMandatory } = shouldPromptUpdate();
  const t = useT();
  const [visible, setVisible] = useState(true);

  const navigateToAppStore = () => {
    const storeURL = Platform.OS === 'ios' ? IOS_STORE_URL : ANDROID_STORE_URL;
    Linking.openURL(storeURL).catch((err) => console.error('Failed to open store URL:', err));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Image
            source={gradientImage}
            style={[styles.gradient, { width: screenWidth - 32 }]}
          />
          <Image
            source={rocketImage}
            style={styles.rocket}
          />
          <Text style={styles.title}>{t('New version')}</Text>
          <Spacer spacing={6} />
          <Text style={styles.subtitle}>
            {isMandatory
              ? t("We've made big improvements to make your experience even better. Update to the latest version to continue.")
              : t('The latest version of the More.com app is here! Update now to enjoy it.')}
          </Text>
          <Spacer spacing={32} />
          <PrimaryButton primaryLabel={t('Update')} onPress={navigateToAppStore} />
          {!isMandatory && (
            <View style={styles.laterButton}>
              <Spacer spacing={12} />
              <SecondaryButton label={t('Maybe later')} onPress={() => setVisible(false)} />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(13, 12, 28, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: Theme.colors.white,
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 140,
    borderRadius: 8,
  },
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 8,
  },
  rocket: {
    position: 'absolute',
    top: -108,
    width: 300,
    height: 300,
    alignSelf: 'center',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.h7,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  laterButton: {
    alignItems: 'center',
  },
});

export default UpdateModal;
