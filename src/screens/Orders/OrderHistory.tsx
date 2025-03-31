import React, { useMemo, useState } from 'react';
import { Platform, FlatList } from 'react-native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';
import Spacer from '@components/Spacer';
import OrdersEmptyState from './OrdersEmptyState';
import OrderHistoryCard from './OrderHistoryCard';

import { ORDER_TYPES } from '../../constants/orders';

const OrderHistory = () => {
  const tabBarHeight = useBottomTabBarHeight();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);

  const orders = {
    allIds: ['8735033840', '1382345757', '7523707750'],
  };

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
        return <OrderHistoryCard orderId={item} />;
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

  return (
    <Container>
      <Header title="Tickets" canGoBack={false} />
      <OrdersSwitch selectedMode={selectedMode} setSelectedMode={setSelectedMode} />
      <Spacer spacing={16} />
      <FlatList
        style={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        data={orders.allIds}
        renderItem={renderItem}
        ListEmptyComponent={EmptyState}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={Footer}
      />
    </Container>
  );
};

export default OrderHistory;
