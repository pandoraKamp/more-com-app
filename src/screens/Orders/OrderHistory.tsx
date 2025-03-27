import React, { useState } from 'react';
import { Platform } from 'react-native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';
import Spacer from '@components/Spacer';
import OrdersEmptyState from './OrdersEmptyState';

import { ORDER_TYPES } from '../../constants/orders';

const OrderHistory = () => {
  const tabBarHeight = useBottomTabBarHeight();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    return () => Intercom.setLauncherVisibility(Visibility.GONE);
  });

  return (
    <Container>
      <Header title="Tickets" canGoBack={false} />
      <OrdersSwitch selectedMode={selectedMode} setSelectedMode={setSelectedMode} />
      <Spacer spacing={16} />
      <OrdersEmptyState selected={selectedMode.toLowerCase()}/>
    </Container>
  );
};

export default OrderHistory;
