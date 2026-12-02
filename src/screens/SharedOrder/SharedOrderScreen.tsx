import React, { useCallback, useEffect, useMemo } from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOrdersStore } from '@store';

import Container from '@components/Container';
import Spacer from '@components/Spacer';
import OrderDetails from '../OrderDetails/OrderDetails';
import OrderDetailsHeader from '../OrderDetails/OrderDetailsHeader';
import DelayedTicketDeliveryWarning from '../OrderDetails/DelayedTicketDeliveryWarning';
import TicketCarousel from '../OrderDetails/TicketCarousel';
import CalendarButton from '../OrderDetails/CalendarButton';
import MoreInfoSection from '../OrderDetails/MoreInfoSection';
import { SharedOrderProvider } from '../OrderDetails/SharedOrderContext';
import SharedOrderNotice from './SharedOrderNotice';
import { useSharedOrderLoad } from './useSharedOrderLoad';

import { Theme } from '@theme';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { ORDERS_ROUTES, SHARE_ROUTES } from '../../constants/routes';
import { ORDER_STATUS } from '../../constants/orderDetails';

type SharedOrderParamList = {
  [SHARE_ROUTES.SHARED_ORDER]: { shareId: string; justAccepted?: boolean };
};

type SharedNavigation = NativeStackNavigationProp<any>;

/**
 * Hides the tab bar while this screen is open. `tabBarVisibility` in MainNavigator is not enough: the owner screen's
 * cleanup sets the bar visible through `setOptions`, which overrides `screenOptions` until the tab route unmounts.
 * On leave the bar is restored only when the Orders list is right below; an owner Order Details below hid it itself.
 */
const useHiddenTabBar = (navigation: SharedNavigation, routeKey: string) => {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    navigation.getParent()?.setOptions({ tabBarStyle: { display: 'none' } });
    return navigation.addListener('beforeRemove', () => {
      const routes = navigation.getState().routes;
      const below = routes[routes.findIndex((entry) => entry.key === routeKey) - 1];
      if (below?.name !== ORDERS_ROUTES.ORDERS) return;
      navigation.getParent()?.setOptions({
        tabBarStyle: [
          { height: Platform.OS === 'ios' ? 88 : 64 + insets.bottom },
          {
            position: 'absolute',
            borderWidth: 0,
            shadowOpacity: 0,
            borderTopWidth: 1,
            borderTopColor: Theme.colors.grey[300],
            backgroundColor: Theme.colors.white,
          },
        ],
      });
    });
  }, [navigation, routeKey, insets.bottom]);
};

/** Confirms a just-accepted invite once the order has loaded, then clears the route flag so it shows once. */
const useAcceptedToast = (hasLoaded: boolean, justAccepted: boolean | undefined, navigation: SharedNavigation) => {
  const t = useT();

  useEffect(() => {
    if (!hasLoaded || !justAccepted) return;
    Toast.show({
      ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
      text1: t('Tickets accepted.'),
      visibilityTime: 3200,
    });
    navigation.setParams({ justAccepted: false });
  }, [hasLoaded, justAccepted, navigation, t]);
};

const SharedOrderScreen = () => {
  const navigation = useNavigation<SharedNavigation>();
  const route = useRoute<RouteProp<SharedOrderParamList, typeof SHARE_ROUTES.SHARED_ORDER>>();
  const { shareId, justAccepted } = route.params;
  const orderDetails = useOrdersStore((state) => state.orderDetails);
  const orderTickets = useOrdersStore((state) => state.orderTickets);

  useHiddenTabBar(navigation, route.key);
  const { sharedBy, isLoading, hasLoaded, failure, load } = useSharedOrderLoad(shareId, navigation);
  // A holder save can land after this screen was left: `load` clears the order store before its own guard, so reload
  // only while this order is focused (a later focus reloads it anyway).
  const reloadIfFocused = useCallback(() => {
    if (navigation.isFocused()) load();
  }, [navigation, load]);

  useAcceptedToast(hasLoaded, justAccepted, navigation);

  const sharedValue = useMemo(() => ({ shareId, sharedBy }), [shareId, sharedBy]);

  if (failure === 'inactive') return <SharedOrderNotice kind="inactive" />;
  if (failure === 'error') return <SharedOrderNotice kind="error" onRetry={load} />;

  const showCalendarButton =
    !isLoading && orderDetails?.status === ORDER_STATUS.COMPLETED && !orderDetails.isUnpaidServiceFee;

  return (
    <Container hasHorizontalPadding={false}>
      <>
        <OrderDetailsHeader title={orderDetails?.eventName} isLoading={isLoading} />
        <ScrollView
          style={styles.container}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
        >
          <SharedOrderProvider value={sharedValue}>
            <OrderDetails isLoading={isLoading} />
            <Spacer spacing={24} />
            <DelayedTicketDeliveryWarning isLoading={isLoading} />
            <TicketCarousel tickets={orderTickets || []} isLoading={isLoading} onHolderSaved={reloadIfFocused} />
            {showCalendarButton ? (
              <>
                <Spacer spacing={24} />
                <CalendarButton />
              </>
            ) : null}
            <Spacer spacing={24} />
            <MoreInfoSection isLoading={isLoading} shareId={shareId} />
            <Spacer spacing={56} />
          </SharedOrderProvider>
        </ScrollView>
      </>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default SharedOrderScreen;
