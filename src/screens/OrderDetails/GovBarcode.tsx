import { useCallback, useEffect, useState } from 'react';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';
import FastImage from 'react-native-fast-image';
import { StyleSheet, Text, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';

import { useOrdersStore } from '@store';
import useIsSamsungDevice from '../../hooks/useIsSamsungDevice';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import { IconButton } from '@components/buttons';
import WalletButtons from './WalletButtons';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { OrderDetailsToastTypes } from '../../constants/toast';

const GovBarcode = ({
  ticketId,
  barcode,
  qrCode = '',
  govShowBarcode,
  status,
  hasBothGovAndNoGov,
}: {
  ticketId: number;
  barcode: number;
  qrCode: string;
  status: typeof ORDER_STATUS;
  govShowBarcode: boolean;
  hasBothGovAndNoGov?: boolean;
}) => {
  const t = useT();
  const contentId = useOrdersStore()?.contentId;
  const isSamsungDevice = useIsSamsungDevice();
  const UIStatus = govShowBarcode ? ORDER_STATUS.NO_GOV : status;
  const govBarcode = govShowBarcode ? barcode : qrCode;

  const UI_MAPPER = {
    [ORDER_STATUS.COMPLETED]: {
      title: (
        <Text style={[styles.semiboldText, { color: Theme.colors.green[500] }]}>{t('Successful verification')}</Text>
      ),
      icon: 'check',
      subtitle: t('Find your ticket in gov.gr wallet'),
      borderColor: Theme.colors.green[500],
      backgroundColor: Theme.colors.green[50],
      extraSpace: hasBothGovAndNoGov ? 19 : 0,
      bottomComponent: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ flexGrow: 1 }} />
          <Text style={styles.normalText}>{t('Find your ticket in gov.gr wallet')}</Text>
          <Spacer spacing={16} />
        </View>
      ),
    },
    [ORDER_STATUS.PENDING]: {
      title: (
        <Text style={[styles.semiboldText, { color: Theme.colors.orange[500] }]}>{t('Pending verification')}</Text>
      ),
      icon: 'clock',
      subtitle: t('Scan the QR code in gov.gr wallet '),
      borderColor: Theme.colors.orange[500],
      backgroundColor: Theme.colors.orange[50],
      extraSpace: hasBothGovAndNoGov ? 19 : 0,
      bottomComponent: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ flexGrow: 1 }} />
          <Text style={styles.normalText}>{t('Scan the QR code in gov.gr wallet')}</Text>
          <Spacer spacing={16} />
        </View>
      ),
    },
    [ORDER_STATUS.NO_GOV]: {
      title: (
        <>
          <Text style={styles.normalText}>
            {t('This ticket can be used to enter the stadium. ')}
            <Text style={styles.semiboldText}>{t('No verification is required ')}</Text>
            <Text style={styles.normalText}>{t('through Gov.gr Wallet.')}</Text>
          </Text>
          <Spacer spacing={7} />
        </>
      ),
      icon: null,
      subtitle: null,
      borderColor: Theme.colors.grey[500],
      backgroundColor: Theme.colors.white,
      extraSpace: 0,
      bottomComponent: (
        <>
          <Spacer spacing={24} />
          <WalletButtons contentId={contentId} ticketId={ticketId} status={status} isGov={true} />
        </>
      ),
    },
  };
  const component = UI_MAPPER[UIStatus];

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
        {
          backgroundColor: component?.backgroundColor,
          borderColor: component?.borderColor,
          minHeight: isSamsungDevice ? 291 : hasBothGovAndNoGov ? 276 : 242,
        },
      ]}
    >
      {component.icon ? <MoreIcons name={component.icon} size={28} color={component?.borderColor} /> : null}
      {component?.title}
      <Spacer spacing={24 + component?.extraSpace} />
      <FastImage
        source={{
          uri: `https://travel.viva.gr/cmstemplates/vivatravelaspx/data/common/barcode.ashx?code=${govBarcode}&type=qrcode&width=64&height=64&hideText=true&linewidth=4`,
          priority: FastImage.priority.high,
        }}
        style={{ width: 64, height: 64 }}
        resizeMode={FastImage.resizeMode.contain}
      />
      <Spacer spacing={8} />
      <View style={styles.codeRow}>
        <Text style={styles.normalText}>{govBarcode}</Text>
        {govShowBarcode ? null : (
          <IconButton name="copy" onPress={copyToClipboard} size={24} style={styles.copyButton} />
        )}
      </View>
      {component?.bottomComponent}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 16,
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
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
