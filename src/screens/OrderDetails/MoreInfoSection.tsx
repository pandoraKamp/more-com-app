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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOrdersStore, useUserStore } from '@store';
import { useSheetBottomInset } from '@components/BottomSheet';

import Billing from './Billing';
import Organiser from './Organiser';
import Spacer from '@components/Spacer';
import ManageOrder, { useManageOrderRows } from './ManageOrder';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import UsefulInformation from './UsefulInformation';
import CancellationPolicy from './CancellationPolicy';
import { useShareStatus } from './sendTickets/useShareStatus';
import { useDismissOnBlur } from './hooks/useDismissOnBlur';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { hasHolderPending } from './helpers/holderPending';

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
        <Text style={styles.normalText} numberOfLines={1}>
          {label}
        </Text>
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

interface MoreOptionsSectionProps {
  isLoading: boolean;
  contentId?: string;
  // Set on a recipient's shared order: no Billing, Organiser or share status (D8, D9)
  shareId?: string;
}

/**
 * The owner row shows under the order conditions, or for Send tickets alone (shareOnly, D6). The recipient row needs
 * at least one ticket, every one deliverable (D9). While a holder is pending, neither row opens an empty menu: the
 * owner needs one row still on offer, the recipient one ready ticket for the PDF (D16).
 */
const useManageRow = (shareId: string | undefined): { showManage: boolean; shareOnly: boolean } => {
  const { hasReadyTicket, showsShareTickets, hasProducts, isReleaseSeatAllowed, canSendTickets } = useManageOrderRows();
  const status = useOrdersStore((state) => state.orderDetails?.status);
  const tickets = useOrdersStore((state) => state.orderTickets) ?? [];
  const allDeliverable = tickets.every((ticket) => ticket.isDeliveryAllowed);
  if (shareId) return { showManage: tickets.length > 0 && allDeliverable && hasReadyTicket, shareOnly: false };
  const isOrderOpen =
    status !== ORDER_STATUS.CANCELLED && status !== ORDER_STATUS.PENDING && status !== ORDER_STATUS.IN_PROGRESS;
  const hasOwnerOption = !hasHolderPending(tickets) || showsShareTickets || hasProducts || isReleaseSeatAllowed;
  const ownerRow = isOrderOpen && allDeliverable && hasOwnerOption;
  return { showManage: ownerRow || canSendTickets, shareOnly: !ownerRow && canSendTickets };
};

const MoreOptionsSection = ({ isLoading, contentId, shareId }: MoreOptionsSectionProps) => {
  const t = useT();
  const isPending = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.PENDING;
  const inProgress = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.IN_PROGRESS;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;
  const hasCancelledTickets = useOrdersStore((state) =>
    state.orderTickets?.every((ticket) => ticket.status === ORDER_STATUS.CANCELLED),
  );
  const { showManage, shareOnly } = useManageRow(shareId);
  useShareStatus(contentId, !shareId && !isLoading);
  const { height: screenHeight } = useWindowDimensions();
  const actionSheetRef = useRef<BottomSheetModalMethods>(null);
  const [currentSelected, setCurrentSelected] = useState<MoreInfoOptions | null>(null);
  const [scrollEnabled, setScrollEnabled] = useState(false);
  const isPresentedRef = useRef(false);
  const { top } = useSafeAreaInsets();
  const bottomInset = useSheetBottomInset();
  useDismissOnBlur(actionSheetRef, currentSelected !== null);
  const renderBackdrop = useCallback(
    (backdropProps: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...backdropProps} disappearsOnIndex={-1} appearsOnIndex={0} />
    ),
    [],
  );

  // A child's onClose can arrive after the sheet closed; dismissing a closed sheet blocks its next present.
  const onDismiss = () => {
    if (isPresentedRef.current) actionSheetRef.current?.dismiss();
    setCurrentSelected(null);
  };

  const handleCloseDrawer = () => {
    onDismiss();
  };

  const openDrawer = (option: MoreInfoOptions) => {
    isPresentedRef.current = true;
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
      {showManage ? <MoreOptionsPressable label={t('Manage your order')} onPress={onPressManageOrder} /> : null}
      <MoreOptionsPressable label={t('Ticket cancellation and change policy')} onPress={onPressCancelOrder} />
      <MoreOptionsPressable label={t('Useful information')} onPress={onPressInfo} />
      {!shareId && !isPending && !inProgress && !isCancelled && !hasCancelledTickets ? (
        <MoreOptionsPressable label={t('Billing')} onPress={onPressBilling} />
      ) : null}
      {!shareId ? <MoreOptionsPressable label={t('Organiser')} onPress={onPressOrganiser} /> : null}
      <Spacer spacing={12} />
      <ReservationDateTime isLoading={isLoading} />
      <BottomSheetModal
        ref={actionSheetRef}
        enableDynamicSizing
        maxDynamicContentSize={screenHeight * 0.9}
        enableOverDrag={false}
        topInset={top}
        keyboardBlurBehavior="restore"
        handleComponent={null}
        backdropComponent={renderBackdrop}
        onDismiss={() => {
          isPresentedRef.current = false;
          setCurrentSelected(null);
          setScrollEnabled(false);
        }}
      >
        <BottomSheetScrollView
          scrollEnabled={scrollEnabled}
          onContentSizeChange={(_w, h) => setScrollEnabled(h > screenHeight)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.actionSheetContainer, { paddingBottom: bottomInset }]}
        >
          {currentSelected === MoreInfoOptions.Manage ? (
            <ManageOrder onClose={handleCloseDrawer} shareOnly={shareOnly} shareId={shareId} />
          ) : null}
          {currentSelected === MoreInfoOptions.Cancel ? <CancellationPolicy /> : null}
          {currentSelected === MoreInfoOptions.Info ? <UsefulInformation onClose={handleCloseDrawer} /> : null}
          {currentSelected === MoreInfoOptions.Billing ? (
            <Billing contentId={contentId ?? ''} onClose={handleCloseDrawer} />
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
