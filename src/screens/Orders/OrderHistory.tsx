import React, { useCallback, useMemo, useState } from 'react';
import { SectionList, Text, StyleSheet, Platform } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';

import { useOrdersStore, useUserStore } from '@store';
import { fetchUser, getOrders, linkUnregistered } from '@api';
import { mapEntertainmentOrders, mapOrderHistory } from '../../mappings/getOrderHistory';
import { mapUserData } from '../../mappings/getUser';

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
  const { setUser, user } = useUserStore();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);
  const { activeTickets, setActiveTickets, pastTickets, setPastTickets, seasonTickets, setSeasonTickets } =
    useOrdersStore();
  const [orders, setOrders] = useState<{ byId: any; allIds: string[] }>({ byId: {}, allIds: [] });
  const [hasSeason, setHasSeason] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  // initial page skeleton flag
  const [isLoading, setIsLoading] = useState(orders.allIds.length === 0);
  // pull-to-refresh flag
  const [refreshing, setRefreshing] = useState(false);
  const [prefix, mobile] = user?.phonenumber?.split(' ') ?? [];

  const {} = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    onSuccess: (data) => {
      setUser(mapUserData(data));
      const [prefix, mobile] = data?.phonenumber?.split(' ') ?? [];
      if (mobile) linkUnregisteredApiCall();
    },
  });
  const { mutate: linkUnregisteredApiCall, isError } = useMutation({
    mutationFn: linkUnregistered,
    onSuccess: () => {
      fetchOrders({ isPast: selectedMode === ORDER_TYPES.PAST, page: currentPage });
    },
    onError: (err) => {
      console.log({ err });
    },
  });

  const {
    mutate: fetchOrders,
    mutateAsync: fetchOrdersAsync, // for pull-to-refresh
    data: response,
    isError: ordersError,
  } = useMutation(({ isPast, page }: { isPast: boolean; page: number }) => getOrders({ isPast, page }), {
    onSuccess: (data, variables) => {
      const page = variables.page;
      const newOrders = mapOrderHistory(data);

      setHasSeason(data.pagination.seasonOrderCount > 0);
      if (data.pagination.seasonOrderCount > 0) {
        setSeasonTickets(mapEntertainmentOrders(data.entertainment, true));
      }

      if (page === 1) {
        setOrders(newOrders);
        if (selectedMode === ORDER_TYPES.ACTIVE) setActiveTickets(newOrders);
        else setPastTickets(newOrders);
      } else {
        setOrders((prev) => {
          const merged = {
            byId: { ...prev.byId, ...newOrders.byId },
            allIds: [...prev.allIds, ...newOrders.allIds],
          };
          if (selectedMode === ORDER_TYPES.ACTIVE) setActiveTickets(merged);
          else setPastTickets(merged);
          return merged;
        });
      }

      setIsLoading(false);
      setHasMore(page < data.pagination.maxNumberOfPages);
      setCurrentPage(page);
    },
    onError: (err) => {
      console.log({ err });
      setIsLoading(false);
    },
  });

  const fetchMoreOrders = () => {
    if (!hasMore || isLoading || refreshing) return;
    const nextPage = currentPage + 1;
    fetchOrders({
      isPast: selectedMode === ORDER_TYPES.PAST,
      page: nextPage,
    });
  };

  // PULL TO REFRESH
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setCurrentPage(1);
      await fetchOrdersAsync({ isPast: selectedMode === ORDER_TYPES.PAST, page: 1 });
      // keep skeleton off; we just refresh the list in place
    } catch (e) {
      // swallow; errors already logged in onError
    } finally {
      setRefreshing(false);
    }
  }, [selectedMode, fetchOrdersAsync]);

  const EmptyState = useMemo(() => () => <OrdersEmptyState selected={selectedMode.toLowerCase()} />, [selectedMode]);

  const renderItem = useCallback(
    ({ item }: { item: string }) => <OrderHistoryCard orderId={item} orders={orders} />,
    [orders],
  );

  const renderSeasonItem = useMemo(
    () =>
      ({ item }: { item: string }) =>
        <OrderHistoryCard orderId={item} orders={seasonTickets} />,
    [seasonTickets],
  );

  const Separator = useMemo(() => () => <Spacer spacing={16} />, []);
  const Footer = useMemo(() => () => <Spacer spacing={82} />, []);

  const renderSectionHeader = useMemo(
    () =>
      ({ title }: { title: string }) => {
        return selectedMode === ORDER_TYPES.ACTIVE && hasSeason ? (
          <>
            <Text style={styles.sectionHeader}>{title}</Text>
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
    const hasData = orderType === ORDER_TYPES.ACTIVE ? activeTickets.allIds.length > 0 : pastTickets.allIds.length > 0;
    if (!hasData) {
      setIsLoading(true);
      fetchOrders({ isPast: orderType === ORDER_TYPES.PAST, page: currentPage });
    } else {
      setOrders(orderType === ORDER_TYPES.ACTIVE ? activeTickets : pastTickets);
    }
    setSelectedMode(orderType);
  };

  if (!mobile || isError || ordersError) {
    return (
      <Container>
        <Header title="Orders" canGoBack={false} isLoading={false} />
        <OrdersSwitch
          selectedMode={selectedMode}
          onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
          onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
          isLoading={false}
        />
        <Spacer spacing={16} />
        <EmptyState />
      </Container>
    );
  }

  return (
    <Container>
      <Header title="Orders" canGoBack={false} isLoading={orders.allIds.length === 0} />
      <OrdersSwitch
        selectedMode={selectedMode}
        onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
        onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
        isLoading={orders.allIds.length === 0}
      />
      <Spacer spacing={16} />
      {isLoading ? (
        <Loader />
      ) : (
        <SectionList
          keyExtractor={(item) => item}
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
                    data: seasonTickets?.allIds,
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
          ListFooterComponent={hasMore ? Loader : Footer}
          onEndReached={fetchMoreOrders}
          onEndReachedThreshold={0.5}
          // Pull-to-refresh
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      )}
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
