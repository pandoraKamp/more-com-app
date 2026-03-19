import { useCallback } from 'react';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';
import FastImage from 'react-native-fast-image';
import { StyleSheet, Text, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { OrderDetailsToastTypes } from '../../constants/toast';

const GovBarcode = ({ ticketId, status }: { ticketId: number; status: typeof ORDER_STATUS }) => {
  const t = useT();
  const qrCode = '2' + ticketId.toString().padStart(11, '0');

  const UI_MAPPER = {
    [ORDER_STATUS.COMPLETED]: {
      title: t('Successful verification'),
      icon: 'check',
      subtitle: t('Scan the QR code in gov.gr wallet '),
      borderColor: Theme.colors.green[500],
      backgroundColor: Theme.colors.green[50],
    },
    [ORDER_STATUS.PENDING]: {
      title: t('Pending verification'),
      icon: 'clock',
      subtitle: t('Find your ticket in gov.gr wallet'),
      borderColor: Theme.colors.orange[500],
      backgroundColor: Theme.colors.orange[50],
    },
  };

  const copyToClipboard = useCallback(() => {
    if (qrCode) {
      Clipboard.setString(qrCode);
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
        text1: 'Copied',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrCode]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: UI_MAPPER[status]?.backgroundColor, borderColor: UI_MAPPER[status]?.borderColor },
      ]}
    >
      <View style={styles.row}>
        <MoreIcons name={UI_MAPPER[status]?.icon} size={24} color={UI_MAPPER[status]?.borderColor} />
        <Spacer spacing={4} horizontal />
        <Text style={[styles.semiboldText, { color: UI_MAPPER[status]?.borderColor }]}>{UI_MAPPER[status]?.title}</Text>
      </View>
      <Spacer spacing={4} />
      <Text style={styles.normalText}>{UI_MAPPER[status]?.subtitle}</Text>
      <Spacer spacing={16} />
      <FastImage
        source={{
          uri: `https://travel.viva.gr/cmstemplates/vivatravelaspx/data/common/barcode.ashx?code=${qrCode}&type=qrcode&width=64&height=64&hideText=true&linewidth=4`,
          priority: FastImage.priority.high,
        }}
        style={{ width: 64, height: 64 }}
        resizeMode={FastImage.resizeMode.contain}
      />
      <Spacer spacing={8} />
      <View style={styles.codeRow}>
        <Text style={styles.normalText}>{qrCode}</Text>
        <IconButton name="copy" onPress={copyToClipboard} size={24} style={styles.copyButton} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyButton: {
    position: 'absolute',
    right: -28,
  },
  semiboldText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  normalText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default GovBarcode;
