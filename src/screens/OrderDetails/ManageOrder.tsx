import { useState } from 'react';
import { useT } from '@transifex/react';
import { Pressable } from 'react-native-gesture-handler';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';
import PrintTickets from './PrintTickets';
import ShareTickets from './ShareTickets';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import CancelTickets from './CancelTickets';

const MODES = {
  SHARE_TICKETS: 'share_tickets',
  PRINT_TICKETS: 'print_tickets',
  PRINT_PRODUCTS: 'print_products',
  CANCEL_TICKETS: 'cancel_tickets',
  RELEASE_SEAT: 'release_seat',
} as const;

const ManageOrderOption = ({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) => {
  return (
    <>
      <Pressable style={({pressed}) => [styles.simpleRow, pressed && styles.pressed]} onPress={onPress}>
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
  const canCancel = useOrdersStore()?.orderDetails?.allowCancel ?? false;
  const isReleaseSeatAllowed = useOrdersStore()?.orderDetails?.isReleaseSeatAllowed ?? false;
  const hasProducts = (useOrdersStore()?.orderDetails?.productsCount ?? 0) > 0;
  const [selectedMode, setSelectedMode] = useState<string | null>(null);

  return !selectedMode ? (
    <>
      <Text style={styles.semiboldText}>{t('Manage your order')}</Text>
      <Spacer spacing={16} />
      <ManageOrderOption
        label={t('Share tickets separately')}
        icon={'export'}
        onPress={() => setSelectedMode(MODES.SHARE_TICKETS)}
      />
      <ManageOrderOption
        label={t('Print tickets')}
        icon={'print'}
        onPress={() => setSelectedMode(MODES.PRINT_TICKETS)}
      />
      {hasProducts ? (
        <ManageOrderOption
          label={t('Print products')}
          icon={'print'}
          onPress={() => setSelectedMode(MODES.PRINT_PRODUCTS)}
        />
      ) : null}
      {canCancel ? (
        <ManageOrderOption
          label={t('Cancel tickets')}
          icon={'x-circle'}
          onPress={() => setSelectedMode(MODES.CANCEL_TICKETS)}
        />
      ) : null}
      {isReleaseSeatAllowed ? (
        <ManageOrderOption
          label={t('Release seat')}
          icon={'x-circle'}
          onPress={() => setSelectedMode(MODES.RELEASE_SEAT)}
        />
      ) : null}
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </>
  ) : selectedMode === MODES.SHARE_TICKETS ? (
    <ShareTickets onClose={onClose}/>
  ) : selectedMode === MODES.PRINT_TICKETS ? (
    <PrintTickets mode={'tickets'} onClose={onClose} />
  ) : selectedMode === MODES.PRINT_PRODUCTS ? (
    <PrintTickets mode={'products'} onClose={onClose} />
  ) : selectedMode === MODES.CANCEL_TICKETS ? (
    <CancelTickets />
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
