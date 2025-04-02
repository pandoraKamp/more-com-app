import React, { useEffect, useMemo, useState } from 'react';
import { Platform, FlatList } from 'react-native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';

import { useOrdersStore } from '@store';
import { mapOrderHistory } from '../../mappings/getOrderHistory';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';
import Spacer from '@components/Spacer';
import OrdersEmptyState from './OrdersEmptyState';
import OrderHistoryCard from './OrderHistoryCard';
import OrderHistorySkeleton from './OrderHistorySkeleton';

import { ORDER_TYPES } from '../../constants/orders';
import { StatusType } from '@types';
import { response } from '../../api/mockData';

const OrderHistory = () => {
  const tabBarHeight = useBottomTabBarHeight();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);
  const [status, setStatus] = useState(StatusType.LOADING);
  const { activeTickets, setActiveTickets, pastTickets, setPastTickets } = useOrdersStore();
  const [orders, setOrders] = useState({ byId: {}, allIds: [] });

  useEffect(() => {
    setOrders(selectedMode === ORDER_TYPES.ACTIVE ? activeTickets : pastTickets);
  }, [selectedMode, activeTickets, pastTickets]);

  useEffect(() => {
    setTimeout(() => {
      selectedMode === ORDER_TYPES.ACTIVE
        ? setActiveTickets(mapOrderHistory(response))
        : setPastTickets(mapOrderHistory(response));
    }, 1000);
  }, [selectedMode]);

  useEffect(() => {
    if (orders.allIds?.length > 0) {
      setStatus(StatusType.SUCCESS);
    }
  }, [orders]);

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    return () => Intercom.setLauncherVisibility(Visibility.GONE);
  });

  const EmptyState = useMemo(
    () => () => {
      return <OrdersEmptyState selected={selectedMode.toLowerCase()} />;
    },
    [selectedMode],
  );

  const renderItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        return <OrderHistoryCard orderId={item} selectedMode={selectedMode} orders={orders}/>;
      },
    [orders],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={16} />;
    },
    [],
  );

  const Footer = useMemo(
    () => () => {
      return <Spacer spacing={82} />;
    },
    [],
  );

  const Loader = () => (
    <>
      <OrderHistorySkeleton />
      <Spacer spacing={16} />
      <OrderHistorySkeleton />
      <Spacer spacing={16} />
      <OrderHistorySkeleton />
    </>
  );

  return (
    <Container>
      <Header title="Tickets" canGoBack={false} />
      <OrdersSwitch selectedMode={selectedMode} setSelectedMode={setSelectedMode} />
      <Spacer spacing={16} />
      {status === StatusType.LOADING ? (
        <Loader />
      ) : (
        <FlatList
          style={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          data={orders?.allIds}
          renderItem={renderItem}
          ListEmptyComponent={EmptyState}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={Footer}
        />
      )}
    </Container>
  );
};

export default OrderHistory;
