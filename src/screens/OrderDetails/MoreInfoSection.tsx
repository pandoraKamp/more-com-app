import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { useOrdersStore } from '@store';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import dayjs from 'dayjs';
import { useRef, useState } from 'react';
import { set } from 'react-hook-form';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import ManageOrder from './ManageOrder';
import CancellationPolicy from './CancellationPolicy';
import UsefulInformation from './UsefulInformation';
import Billing from './Billing';
import Organiser from './Organiser';
import { ORDER_STATUS } from '../../constants/orderDetails';

const enum MoreInfoOptions {
  Manage = 'manage',
  Cancel = 'cancel',
  Info = 'info',
  Billing = 'billing',
  Organiser = 'organiser',
}

const MoreOptionsPressable = ({ label, onPress }: { label: string; onPress: () => void }) => {
  return (
    <>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <Text style={styles.normalText}>{label}</Text>
        <MoreIcons name={'chevron-bold'} size={24} />
      </Pressable>
      <Spacer spacing={10} />
      <Divider color={Theme.colors.darkBlue[50]} />
      <Spacer spacing={10} />
    </>
  );
};

const MoreOptionsSection = () => {
  const t = useT();
  const reservationDateTime = useOrdersStore()?.orderDetails?.reservationDateTime;
  const isPending = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.PENDING;
  const inProgress = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.IN_PROGRESS;
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const [currentSelected, setCurrentSelected] = useState<MoreInfoOptions | null>(null);

  const onDismiss = () => {
    actionSheetRef.current?.hide();
    setCurrentSelected(null);
  };

  const onPressManageOrder = () => {
    setCurrentSelected(MoreInfoOptions.Manage);
    actionSheetRef.current?.show();
  };

  const onPressCancelOrder = () => {
    setCurrentSelected(MoreInfoOptions.Cancel);
    actionSheetRef.current?.show();
  };

  const onPressInfo = () => {
    setCurrentSelected(MoreInfoOptions.Info);
    actionSheetRef.current?.show();
  };

  const onPressBilling = () => {
    setCurrentSelected(MoreInfoOptions.Billing);
    actionSheetRef.current?.show();
  };

  const onPressOrganiser = () => {
    setCurrentSelected(MoreInfoOptions.Organiser);
    actionSheetRef.current?.show();
  };

  return (
    <View style={styles.container}>
      <MoreOptionsPressable label={t('Manage your order')} onPress={onPressManageOrder} />
      <MoreOptionsPressable label={t('Ticket cancellation and change policy')} onPress={onPressCancelOrder} />
      <MoreOptionsPressable label={t('Useful information')} onPress={onPressInfo} />
      {!isPending && !inProgress ? <MoreOptionsPressable label={t('Βilling')} onPress={onPressBilling} /> : null}
      <MoreOptionsPressable label={t('Organiser')} onPress={onPressOrganiser} />
      <Spacer spacing={12} />
      <Text style={styles.footerText}>{t('Reservation date')}</Text>
      <Spacer spacing={2} />
      <Text style={styles.semiboldText}>{dayjs(reservationDateTime).format('DD MMM YYYY, HH:mm')}</Text>
      <View style={{ width: '100%' }}>
        <ActionSheet ref={actionSheetRef} gestureEnabled={false} indicatorStyle={styles.indicator} onClose={onDismiss}>
          <Spacer spacing={20} />
          <View style={[styles.actionSheetContainer, { maxHeight: useWindowDimensions()?.height - 200 }]}>
            {currentSelected === MoreInfoOptions.Manage ? <ManageOrder /> : null}
            {currentSelected === MoreInfoOptions.Cancel ? <CancellationPolicy /> : null}
            {currentSelected === MoreInfoOptions.Info ? <UsefulInformation /> : null}
            {currentSelected === MoreInfoOptions.Billing ? <Billing /> : null}
            {currentSelected === MoreInfoOptions.Organiser ? <Organiser /> : null}
          </View>
        </ActionSheet>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  actionSheetContainer: {
    paddingHorizontal: 16,
  },
  pressed: {
    opacity: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  footerText: {
    color: Theme.colors.darkBlue[200],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  indicator: {
    marginTop: 16,
    width: 48,
    height: 4,
    backgroundColor: Theme.colors.darkBlue[200],
  },
});

export default MoreOptionsSection;
