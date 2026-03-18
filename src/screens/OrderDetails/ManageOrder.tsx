import { useState } from 'react';
import { useT } from '@transifex/react';
import { Platform, StyleSheet, Text, Pressable } from 'react-native';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';
import ExportTickets from './ExportTickets';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import CancelTickets from './CancelTickets';
import { ORDER_STATUS } from '../../constants/orderDetails';

const MODES = {
  SHARE_TICKETS: 'share_tickets',
  SHARE_PRODUCTS: 'share_products',
  CANCEL_TICKETS: 'cancel_tickets',
  RELEASE_SEAT: 'release_seat',
} as const;

const ManageOrderOption = ({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) => {
  return (
    <>
      <Pressable style={({ pressed }) => [styles.simpleRow, pressed && styles.pressed]} onPress={onPress}>
        <MoreIcons name={icon} color={Theme.colors.darkBlue[900]} size={24} />
        <Spacer spacing={4} horizontal />
        <Text style={styles.normalText}>{label}</Text>
      </Pressable>
      <Spacer spacing={4} />
    </>
  );
};

const ManageOrder = ({ onClose }: { onClose: () => void }) => {
  const t = useT();
  const isCompleted = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.COMPLETED;
  const canCancel = useOrdersStore()?.orderDetails?.allowCancel ?? false;
  const isReleaseSeatAllowed = useOrdersStore()?.orderDetails?.isReleaseSeatAllowed ?? false;
  const hasProducts = (useOrdersStore()?.orderDetails?.productsCount ?? 0) > 0;
  const productsCount = useOrdersStore()?.orderDetails?.productsCount ?? 0;
  const ticketsCount = useOrdersStore()?.orderDetails?.ticketsCount ?? 0;
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  const ticketsTitle = ticketsCount > 1 ? t('Share tickets separately') : t('Share ticket');
  const productsTitle = productsCount > 1 ? t('Share products separately') : t('Share product');
  const hasDelayedTicketDelivery =
    useOrdersStore((state) => state.orderTickets?.some((ticket) => !ticket.isDeliveryAllowed)) ?? false;

  return !selectedMode ? (
    <>
      <Text style={styles.semiboldText}>{t('Manage your order')}</Text>
      <Spacer spacing={16} />
      {isCompleted && !hasDelayedTicketDelivery ? (
        <ManageOrderOption label={ticketsTitle} icon={'export'} onPress={() => setSelectedMode(MODES.SHARE_TICKETS)} />
      ) : null}
      {hasProducts ? (
        <ManageOrderOption
          label={productsTitle}
          icon={'export'}
          onPress={() => setSelectedMode(MODES.SHARE_PRODUCTS)}
        />
      ) : null}
      {canCancel ? (
        <ManageOrderOption
          label={t('Cancel tickets')}
          icon={'x-circle'}
          onPress={() => setSelectedMode(MODES.CANCEL_TICKETS)}
        />
      ) : null}
      {/* {isReleaseSeatAllowed ? (
        <ManageOrderOption
          label={t('Release seat')}
          icon={'x-circle'}
          onPress={() => setSelectedMode(MODES.RELEASE_SEAT)}
        />
      ) : null} */}
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </>
  ) : selectedMode === MODES.SHARE_TICKETS ? (
    <ExportTickets mode={'tickets'} title={ticketsTitle} onClose={onClose} />
  ) : selectedMode === MODES.SHARE_PRODUCTS ? (
    <ExportTickets mode={'products'} title={productsTitle} onClose={onClose} />
  ) : selectedMode === MODES.CANCEL_TICKETS ? (
    <CancelTickets onClose={onClose} />
  ) : null;
};

const styles = StyleSheet.create({
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
  },
  pressed: {
    backgroundColor: Theme.colors.purple[50],
    borderRadius: 8,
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

export default ManageOrder;
