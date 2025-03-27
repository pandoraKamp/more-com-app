import React, { useState } from 'react';
import { Platform } from 'react-native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';

const OrderHistory = () => {
  const tabBarHeight = useBottomTabBarHeight();
  const [selectedMode, setSelectedMode] = useState('ACTIVE');

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    return () => Intercom.setLauncherVisibility(Visibility.GONE);
  });

  return (
    <Container>
      <Header title="Tickets" canGoBack={false} />
      <OrdersSwitch selectedMode={selectedMode} setSelectedMode={setSelectedMode} />
    </Container>
  );
};

export default OrderHistory;
