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
import { GovTicketType } from '../../types/orderDetails';

const GovBarcode = ({
  ticketId,
  barcode,
  qrCode = '',
  govShowBarcode,
  status,
  govTicketType
}: {
  ticketId: number;
  barcode: number;
  qrCode: string;
  status: typeof ORDER_STATUS;
  govShowBarcode: boolean;
  govTicketType: GovTicketType
}) => {
  const t = useT();
  const contentId = useOrdersStore()?.contentId;
  const isSamsungDevice = useIsSamsungDevice();
  const UIStatus = govShowBarcode ? ORDER_STATUS.NO_GOV : status;
  const govBarcode = govShowBarcode ? barcode : qrCode;

  const UI_MAPPER = {
    [ORDER_STATUS.COMPLETED]: {
      title: (
        <View style={{ paddingTop: 5 }}>
          <Text style={[styles.semiboldText, { color: Theme.colors.green[500] }]}>{t('Successful verification')}</Text>
        </View>
      ),
      icon: 'check',
      subtitle: t('Find your ticket in gov.gr wallet'),
      borderColor: Theme.colors.green[500],
      backgroundColor: Theme.colors.green[50],
      extraSpace: 28,
      bottomComponent: null,
    },
    [ORDER_STATUS.PENDING]: {
      title: (
        <View style={{ paddingTop: 5 }}>
          <Text style={[styles.semiboldText, { color: Theme.colors.orange[500] }]}>{t('Pending verification')}</Text>
        </View>
      ),
      icon: 'clock',
      subtitle: t('Scan the QR code in gov.gr wallet '),
      borderColor: Theme.colors.orange[500],
      backgroundColor: Theme.colors.orange[50],
      extraSpace: 28,
      bottomComponent: (
        <>
          <Spacer spacing={12} />
          <WalletButtons
            contentId={contentId}
            ticketId={ticketId}
            status={status}
            govStatus={status}
            govTicketType={govTicketType}
            isGov={true}
            govCode={qrCode}
          />
        </>
      ),
    },
    [ORDER_STATUS.NO_GOV]: {
      title: (
        <View style={styles.noGovTitle}>
          <Text style={styles.normalText} numberOfLines={3}>
            {t('This ticket can be used to enter the stadium. ')}
            <Text style={styles.semiboldText}>{t('No verification is required ')}</Text>
            <Text style={styles.normalText}>{t('through Gov.gr Wallet.')}</Text>
          </Text>
        </View>
      ),
      icon: null,
      subtitle: null,
      borderColor: Theme.colors.grey[500],
      backgroundColor: Theme.colors.white,
      extraSpace: 12,
      bottomComponent: (
        <>
          <Spacer spacing={8} />
          <WalletButtons contentId={contentId} ticketId={ticketId} status={status} isGov={true} />
        </>
      ),
    },
  };
  const component = UI_MAPPER[UIStatus];

  const copyToClipboard = useCallback(() => {
    if (qrCode) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (Clipboard as any).setString(qrCode, { android: { toast: false } });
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
          minHeight: isSamsungDevice ? 300 : 258,
        },
      ]}
    >
      <View style={styles.codeRow}>
        {component.icon ? <MoreIcons name={component.icon} size={28} color={component?.borderColor} /> : null}
        {component?.title}
      </View>
      {component.subtitle ? (
        <>
          <Spacer spacing={4} />
          <Text style={styles.normalText}>{component.subtitle}</Text>
        </>
      ) : null}
      <Spacer spacing={component.extraSpace} />
      <FastImage
        source={{
          uri: `https://travel.viva.gr/cmstemplates/vivatravelaspx/data/common/barcode.ashx?code=${govBarcode}&type=qrcode&width=80&height=80&hideText=true&linewidth=4`,
          priority: FastImage.priority.high,
        }}
        style={{ width: 80, height: 80 }}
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
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  noGovTitle: { paddingTop: 8, height: 68 },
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
    lineHeight: 16,
  },
  normalText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default GovBarcode;
