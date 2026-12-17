import dayjs from 'dayjs';
import { useT } from '@transifex/react';
import { useCallback, useRef, useState } from 'react';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useOrdersStore, useUserStore } from '@store';

import Billing from './Billing';
import Organiser from './Organiser';
import Spacer from '@components/Spacer';
import ManageOrder from './ManageOrder';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import UsefulInformation from './UsefulInformation';
import CancellationPolicy from './CancellationPolicy';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';

const enum MoreInfoOptions {
  Manage = 'manage',
  Cancel = 'cancel',
  Info = 'info',
  Billing = 'billing',
  Organiser = 'organiser',
}

const MoreOptionsSkeleton = () => {
  return (
    <>
      <SkeletonContent
        isLoading={true}
        layout={[{ key: 'text', width: 176, height: 16 }]}
        boneColor={Theme.colors.grey[600]}
        containerStyle={{ flex: 1 }}
      />
      <Spacer spacing={10} />
      <Divider color={Theme.colors.darkBlue[50]} />
      <Spacer spacing={10} />
    </>
  );
};

const MoreOptionsPressable = ({ label, onPress }: { label: string; onPress: () => void }) => {
  return (
    <>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <Text style={styles.normalText} numberOfLines={1}>{label}</Text>
        <MoreIcons name={'chevron-bold'} size={24} />
      </Pressable>
      <Spacer spacing={10} />
      <Divider color={Theme.colors.darkBlue[50]} />
      <Spacer spacing={10} />
    </>
  );
};

const ReservationDateTime = ({ isLoading }: { isLoading: boolean }) => {
  const t = useT();
  const reservationDateTime = useOrdersStore()?.orderDetails?.reservationDateTime;
  const language = useUserStore()?.selectedLanguage?.code ?? 'el';

  if (isLoading) {
    return (
      <SkeletonContent
        isLoading={isLoading}
        layout={[
          { key: 'text', width: 176, height: 16, marginBottom: 4 },
          { key: 'text2', width: 176, height: 16 },
        ]}
        boneColor={Theme.colors.grey[600]}
        containerStyle={{ flex: 1 }}
      />
    );
  }

  return (
    <>
      <Text style={styles.footerText}>{t('Reservation date')}</Text>
      <Spacer spacing={2} />
      <Text style={styles.semiboldText}>
        {dayjs(reservationDateTime).locale(language).format('DD MMM YYYY, HH:mm')}
      </Text>
    </>
  );
};

const MoreOptionsSection = ({ isLoading, contentId }: { isLoading: boolean; contentId: string }) => {
  const t = useT();
  const isPending = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.PENDING;
  const inProgress = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.IN_PROGRESS;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;
  const hasCancelledTickets = useOrdersStore((state) =>
    state.orderTickets?.every((ticket) => ticket.status === ORDER_STATUS.CANCELLED),
  );
  const hasDelayedTicketDelivery =
    useOrdersStore((state) => state.orderTickets?.some((ticket) => !ticket.isDeliveryAllowed)) ?? false;
  const { height: screenHeight } = useWindowDimensions();
  const actionSheetRef = useRef<BottomSheetModalMethods>(null);
  const [currentSelected, setCurrentSelected] = useState<MoreInfoOptions | null>(null);
  const [scrollEnabled, setScrollEnabled] = useState(false);
  const isSwitchingDrawer = useRef(false);
  const renderBackdrop = useCallback(
    (backdropProps: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...backdropProps} disappearsOnIndex={-1} appearsOnIndex={0} />
    ),
    [],
  );

  const onDismiss = () => {
    actionSheetRef.current?.dismiss();
    setCurrentSelected(null);
  };

  const handleCloseDrawer = () => {
    onDismiss();
  };

  const openDrawer = (option: MoreInfoOptions) => {
    if (currentSelected !== null) {
      isSwitchingDrawer.current = true;
    }
    setCurrentSelected(option);
    actionSheetRef.current?.present();
  };

  const onPressManageOrder = () => openDrawer(MoreInfoOptions.Manage);
  const onPressCancelOrder = () => openDrawer(MoreInfoOptions.Cancel);
  const onPressInfo = () => openDrawer(MoreInfoOptions.Info);
  const onPressBilling = () => openDrawer(MoreInfoOptions.Billing);
  const onPressOrganiser = () => openDrawer(MoreInfoOptions.Organiser);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <MoreOptionsSkeleton />
        <MoreOptionsSkeleton />
        <MoreOptionsSkeleton />
        <MoreOptionsSkeleton />
        <MoreOptionsSkeleton />
        <Spacer spacing={12} />
        <ReservationDateTime isLoading={true} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!isCancelled && !isPending && !inProgress && !hasDelayedTicketDelivery ? (
        <MoreOptionsPressable label={t('Manage your order')} onPress={onPressManageOrder} />
      ) : null}
      <MoreOptionsPressable label={t('Ticket cancellation and change policy')} onPress={onPressCancelOrder} />
      <MoreOptionsPressable label={t('Useful information')} onPress={onPressInfo} />
      {!isPending && !inProgress && !isCancelled && !hasCancelledTickets ? (
        <MoreOptionsPressable label={t('Billing')} onPress={onPressBilling} />
      ) : null}
      <MoreOptionsPressable label={t('Organiser')} onPress={onPressOrganiser} />
      <Spacer spacing={12} />
      <ReservationDateTime isLoading={isLoading} />
      <BottomSheetModal
        ref={actionSheetRef}
        enableDynamicSizing
        maxDynamicContentSize={screenHeight * 0.9}
        enableOverDrag={false}
        handleComponent={null}
        backdropComponent={renderBackdrop}
        onDismiss={() => {
          if (isSwitchingDrawer.current) {
            isSwitchingDrawer.current = false;
            return;
          }
          setCurrentSelected(null);
          setScrollEnabled(false);
        }}
      >
        <BottomSheetScrollView
          scrollEnabled={scrollEnabled}
          onContentSizeChange={(_w, h) => setScrollEnabled(h > screenHeight)}
          contentContainerStyle={styles.actionSheetContainer}
        >
          {currentSelected === MoreInfoOptions.Manage ? <ManageOrder onClose={handleCloseDrawer} /> : null}
          {currentSelected === MoreInfoOptions.Cancel ? (
            <CancellationPolicy
              allowCancel={useOrdersStore.getState()?.orderDetails?.allowCancel}
              allowUpdate={useOrdersStore.getState()?.orderDetails?.allowUpdate}
              cancellationPolicy={useOrdersStore.getState()?.orderDetails?.cancellationPolicy}
            />
          ) : null}
          {currentSelected === MoreInfoOptions.Info ? (
            <UsefulInformation
              eventId={useOrdersStore.getState()?.orderDetails?.eventId}
              eventProperties={useOrdersStore.getState()?.eventProperties}
              onClose={handleCloseDrawer}
            />
          ) : null}
          {currentSelected === MoreInfoOptions.Billing ? (
            <Billing contentId={contentId} onClose={handleCloseDrawer} />
          ) : null}
          {currentSelected === MoreInfoOptions.Organiser ? <Organiser onClose={handleCloseDrawer} /> : null}
        </BottomSheetScrollView>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  indicator: { backgroundColor: 'transparent', width: 0, height: 0, marginBottom: 0, marginTop: 0 },
  actionSheetContainer: {
    paddingHorizontal: 16,
    paddingTop: 24,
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
    width: '90%',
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
});

export default MoreOptionsSection;
