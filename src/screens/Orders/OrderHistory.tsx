import React, { useEffect, useMemo, useState } from 'react';
import { Platform, FlatList, SectionList, Text, StyleSheet } from 'react-native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';

import { useOrdersStore } from '@store';
import { mapEntertainmentOrders, mapOrderHistory } from '../../mappings/getOrderHistory';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';
import Spacer from '@components/Spacer';
import OrdersEmptyState from './OrdersEmptyState';
import OrderHistoryCard from './OrderHistoryCard';
import OrderHistorySkeleton from './OrderHistorySkeleton';

import { ORDER_TYPES } from '../../constants/orders';
import { StatusType } from '@types';
import { pastResponse, response } from '../../api/mockData';
import { Theme } from '@theme';

const OrderHistory = () => {
  const tabBarHeight = useBottomTabBarHeight();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);
  const [status, setStatus] = useState(StatusType.LOADING);
  const { activeTickets, setActiveTickets, pastTickets, setPastTickets, seasonTickets, setSeasonTickets } =
    useOrdersStore();
  const [orders, setOrders] = useState({ byId: {}, allIds: [] });
  const hasSeason = response.Pagination.SeasonTicketsCount > 0;

  useEffect(() => {
    setTimeout(() => {
      hasSeason ? setSeasonTickets(mapEntertainmentOrders(response.Entertainment, true)) : null;
      setActiveTickets(mapOrderHistory(response));
      setPastTickets(mapOrderHistory(pastResponse));
      setStatus(StatusType.SUCCESS);
    }, 1000);
  }, [response, selectedMode]);

  useEffect(() => {
    if (status === StatusType.SUCCESS) {
      setOrders(selectedMode === ORDER_TYPES.ACTIVE ? activeTickets : pastTickets);
    }
  }, [status, activeTickets, pastTickets]);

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
        return <OrderHistoryCard orderId={item} orders={orders} />;
      },
    [orders],
  );

  const renderSeasonItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        return <OrderHistoryCard orderId={item} orders={seasonTickets} />;
      },
    [seasonTickets],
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

  const renderSectionHeader = useMemo(
    () =>
      ({ title, length }: { title: string; length: number }) => {
        return selectedMode === ORDER_TYPES.ACTIVE ? (
          <>
            <Text style={styles.sectionHeader}>{`${title} (${length})`}</Text>
            <Spacer spacing={8} />
          </>
        ) : null;
      },
    [selectedMode],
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

  const onSwitchPress = (orderType: keyof typeof ORDER_TYPES) => {
    setOrders(orderType === ORDER_TYPES.ACTIVE ? activeTickets : pastTickets);
    setSelectedMode(orderType);
  };

  return (
    <Container>
      <Header title="Tickets" canGoBack={false} />
      <OrdersSwitch
        selectedMode={selectedMode}
        onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
        onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
      />
      <Spacer spacing={16} />
      {status === StatusType.LOADING ? <Loader /> : null}
      {status === StatusType.SUCCESS ? (
        <SectionList
          style={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          sections={[
            ...(selectedMode === ORDER_TYPES.ACTIVE && hasSeason
              ? [{ id: 1, title: 'Season tickets', data: seasonTickets.allIds }]
              : []),
            { id: 2, title: 'Tickets', data: orders.allIds },
          ]}
          renderItem={({ item, section }) => (section.id === 1 ? renderSeasonItem({ item }) : renderItem({ item }))}
          renderSectionFooter={Separator}
          renderSectionHeader={({ section: { title, data } }) => renderSectionHeader({ title, length: data.length })}
          ListEmptyComponent={EmptyState}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={Footer}
        />
      ) : null}
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionHeader: {
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});

export default OrderHistory;
