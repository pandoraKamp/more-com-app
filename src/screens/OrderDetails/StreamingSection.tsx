import { useCallback } from 'react';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';
import Clipboard from '@react-native-clipboard/clipboard';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { useOrdersStore } from '@store';

import { IconButton, PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const StreamingSection = () => {
  const t = useT();
  const accessCode = useOrdersStore()?.orderStreamingVideo?.code;
  const url = useOrdersStore()?.orderStreamingVideo?.streamingUrl;

  const handleWatchOnlinePress = () => {
    if (url) {
      // Open the streaming URL in a web view or external browser
      Linking.openURL(url);
    }
  };

  const copyToClipboard = useCallback(() => {
    if (accessCode) {
      Clipboard.setString(accessCode);
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
        text1: t('Copied'),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessCode]);

  if (!accessCode || !url) {
    return null; // Don't render the section if access code or URL is missing
  }

  return (
    <View style={styles.container}>
      <View style={styles.innerContainer}>
        <Text style={styles.semiboldText}>{t('Access code')}</Text>
        <Spacer spacing={16} />
        <View style={styles.row}>
          <View style={styles.codeContainer}>
            <Text style={styles.normalText}>{accessCode}</Text>
            <Spacer spacing={4} horizontal />
            <IconButton name="copy" onPress={copyToClipboard} size={24} />
          </View>
          <Spacer spacing={16} horizontal />
          <PrimaryButton primaryLabel={t('Watch online')} onPress={handleWatchOnlinePress} fitContent />
        </View>
      </View>
      <Spacer spacing={24} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  innerContainer: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    paddingHorizontal: 16,
    borderRadius: 8,
    padding: 8,
  },
  codeContainer: {
    flex: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.grey[500],
    borderRadius: 8,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderStyle: 'dashed',
    textDecorationStyle: 'dashed',
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});
export default StreamingSection;
