import React, { useEffect, useMemo, useState } from 'react';
import { SectionList, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation } from '@tanstack/react-query';

import { useOrdersStore } from '@store';
import { getOrders, linkUnregistered } from '@api';
import { mapEntertainmentOrders, mapOrderHistory } from '../../mappings/getOrderHistory';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';
import Spacer from '@components/Spacer';
import OrdersEmptyState from './OrdersEmptyState';
import OrderHistoryCard from './OrderHistoryCard';
import OrderHistorySkeleton from './OrderHistorySkeleton';

import { ORDER_TYPES } from '../../constants/orders';
import { Theme } from '@theme';

const OrderHistory = () => {
  const t = useT();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);
  const { activeTickets, setActiveTickets, pastTickets, setPastTickets, seasonTickets, setSeasonTickets } =
    useOrdersStore();
  const [orders, setOrders] = useState({ byId: {}, allIds: [] });
  const [hasSeason, setHasSeason] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const {
    mutate: fetchOrders,
    data: response,
    isLoading: ordersLoading,
    isSuccess,
  } = useMutation(({ isPast }) => getOrders({ isPast }), {
    onSuccess: (data) => {
      setHasSeason(data.pagination.seasonOrderCount > 0);
      hasSeason ? setSeasonTickets(mapEntertainmentOrders(data.entertainment, true)) : null;
      const tempOrders = mapOrderHistory(data);
      selectedMode === ORDER_TYPES.ACTIVE ? setActiveTickets(tempOrders) : setPastTickets(tempOrders);
      setOrders(mapOrderHistory(data));
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const { mutate: linkUnregisteredApiCall, isLoading: isLinkUnregusterLoading } = useMutation({
    mutationFn: linkUnregistered,
    onSuccess: () => {
      fetchOrders({ isPast: selectedMode === ORDER_TYPES.PAST });
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const [isLoading, setIsLoading] = useState(ordersLoading || isLinkUnregusterLoading);

  // const fetchMoreOrders = () => {
  //   if (!hasMore) return;
  //   const newPage = currentPage + 1;
  //   const newOrders = mapOrderHistory(
  //       selectedMode === ORDER_TYPES.ACTIVE ? generatePaginatedResponse(newPage) : pastResponse
  //   );
  //   setOrders((prevOrders) => {
  //     const updatedById = { ...prevOrders.byId, ...newOrders.byId };
  //     const updatedAllIds = Array.from(new Set([...prevOrders.allIds, ...newOrders.allIds]));
  //     return { byId: updatedById, allIds: updatedAllIds };
  //   });
  //   setActiveTickets(orders);
  //   setCurrentPage(newPage);
  //   setHasMore(newOrders.allIds.length > orders.allIds.length);
  //   setStatus(StatusType.SUCCESS);
  // };

  useEffect(() => {
    linkUnregisteredApiCall();
  }, []);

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

  const onSwitchPress = (orderType: string) => {
    setSelectedMode(orderType);
    const hasData = orderType === ORDER_TYPES.ACTIVE ? activeTickets.allIds.length > 0 : pastTickets.allIds.length > 0;
    if (!hasData) {
      fetchOrders({ isPast: orderType === ORDER_TYPES.PAST });
    }
    setOrders(orderType === ORDER_TYPES.ACTIVE ? activeTickets : pastTickets);
  };

  return (
    <Container>
      <Header title="Orders" canGoBack={false} isLoading={isLinkUnregusterLoading} />
      <OrdersSwitch
        selectedMode={selectedMode}
        onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
        onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
        isLoading={isLinkUnregusterLoading}
      />
      <Spacer spacing={16} />
      {isLinkUnregusterLoading|| ordersLoading ? <Loader /> : null}
      {isSuccess ? (
        <SectionList
          style={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          sections={[
            ...(selectedMode === ORDER_TYPES.ACTIVE && hasSeason
              ? [
                  {
                    id: 1,
                    title: t('Season tickets'),
                    length: response?.pagination.seasonOrderCount,
                    data: seasonTickets.allIds,
                  },
                ]
              : []),
            { id: 2, title: t('Tickets'), length: orders?.allIds?.length, data: orders?.allIds },
          ]}
          renderItem={({ item, section }) => (section.id === 1 ? renderSeasonItem({ item }) : renderItem({ item }))}
          renderSectionFooter={Separator}
          renderSectionHeader={({ section: { title, length } }) => renderSectionHeader({ title, length })}
          ListEmptyComponent={EmptyState}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={Footer}
          ListFooterComponent={hasMore ? Loader : Footer}
          // onEndReached={fetchMoreOrders}
          onEndReachedThreshold={0.5}
        />
      ) : null}
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionHeader: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
});

export default OrderHistory;
