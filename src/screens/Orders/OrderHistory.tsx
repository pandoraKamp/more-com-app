import React, { useCallback, useMemo, useState } from 'react';
import { SectionList, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { useOrdersStore, useUserStore } from '@store';
import { fetchUser, getOrders, linkUnregistered } from '@api';
import { mapOrderHistory } from '../../mappings/getOrderHistory';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';
import Spacer from '@components/Spacer';
import OrdersEmptyState from './OrdersEmptyState';
import OrderHistoryCard from './OrderHistoryCard';
import OrderHistorySkeleton from './OrderHistorySkeleton';
import Error from '@components/errorHandling/Error';

import { ORDER_TYPES } from '../../constants/orders';
import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../constants/routes';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';

const OrderHistory = ({ navigation }) => {
  const t = useT();
  const { setUser, user } = useUserStore();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);
  const {
    activeTickets,
    setActiveTickets,
    pastTickets,
    setPastTickets,
    seasonTickets,
    setSeasonTickets,
    pastSeasonTickets,
    setPastSeasonTickets,
  } = useOrdersStore();
  const [hasSeasonActive, setHasSeasonActive] = useState(false);
  const [hasSeasonPast, setHasSeasonPast] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const tabBarHeight = useBottomTabBarHeight();

  const orders = useMemo(() => {
    return selectedMode === ORDER_TYPES.ACTIVE ? activeTickets : pastTickets;
  }, [selectedMode, activeTickets, pastTickets]);
  // main loading state (skeleton)
  const [isLoading, setIsLoading] = useState(orders.allIds.length === 0);
  // pull-to-refresh flag
  const [refreshing, setRefreshing] = useState(false);
  const [prefix, mobile] = user?.phonenumber?.split(' ') ?? [];
  const {} = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    enabled: !user?.id,
  });
  const { isError } = useQuery({
    queryFn: linkUnregistered,
    retry: 2,
    enabled: !!user?.phonenumber,
    onSuccess: () => {
      fetchOrders({ isPast: selectedMode === ORDER_TYPES.PAST, page: currentPage, requestMode: selectedMode });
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
    isLoading: ordersLoading,
  } = useMutation(({ isPast, page }: { isPast: boolean; page: number }) => getOrders({ isPast, page }), {
    onSuccess: (data, variables) => {
      const page = variables.page;
      const isPast = variables.isPast;
      const mappedData = mapOrderHistory(data, isPast);

      // Set season flags based on request mode (not current selectedMode)

      if (data.pagination.seasonOrderCount > 0) {
        if (mappedData.seasonTickets.allIds.length > 0) {
          const seasonSetter = isPast ? setPastSeasonTickets : setSeasonTickets;
          const prev = isPast ? pastSeasonTickets : seasonTickets;
          seasonSetter(mappedData.seasonTickets);
          if (isPast) {
            setHasSeasonPast(mappedData.seasonTickets.allIds.length > 0 || pastSeasonTickets.allIds.length > 0);
          } else {
            setHasSeasonActive(mappedData.seasonTickets.allIds.length > 0 || seasonTickets.allIds.length > 0);
          }
          if (page === 1) {
          } else {
            seasonSetter({
              byId: { ...prev.byId, ...mappedData.seasonTickets.byId },
              allIds: [...new Set([...prev.allIds, ...mappedData.seasonTickets.allIds])],
            });
          }
        }
      }

      const prev = isPast ? pastTickets : activeTickets;
      // merge old and new orders
      const merged = {
        byId: { ...prev.byId, ...mappedData.regularOrders.byId },
        allIds: [...new Set([...prev.allIds, ...mappedData.regularOrders.allIds])], // remove duplicates
      };
      if (isPast) setPastTickets(merged);
      else setActiveTickets(merged);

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
      ({ item }: { item: string }) => {
        const seasonOrders = selectedMode === ORDER_TYPES.ACTIVE ? seasonTickets : pastSeasonTickets;
        return <OrderHistoryCard orderId={item} orders={seasonOrders || { byId: {}, allIds: [] }} />;
      },
    [seasonTickets, pastSeasonTickets, selectedMode],
  );

  const Separator = useMemo(() => () => <Spacer spacing={16} />, []);
  const Footer = useMemo(() => () => <Spacer spacing={tabBarHeight + 74} />, [tabBarHeight]);

  const renderSectionHeader = useMemo(
    () =>
      ({ title }: { title: string }) => {
        if (selectedMode === ORDER_TYPES.PAST) return;
        const currentHasSeason = selectedMode === ORDER_TYPES.ACTIVE ? hasSeasonActive : hasSeasonPast;
        return currentHasSeason ? (
          <>
            <Text style={styles.sectionHeader}>{title}</Text>
            <Spacer spacing={8} />
          </>
        ) : null;
      },
    [selectedMode, hasSeasonActive, hasSeasonPast],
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
    // if (ordersLoading) return;
    setSelectedMode(orderType);

    const hasData = orderType === ORDER_TYPES.ACTIVE ? activeTickets.allIds.length > 0 : pastTickets.allIds.length > 0;
    if (!hasData) {
      setIsLoading(true);
      fetchOrders({ isPast: orderType === ORDER_TYPES.PAST, page: 1 });
    }
  };

  const sections = useMemo(() => {
    const seasonData =
      selectedMode === ORDER_TYPES.ACTIVE ? seasonTickets?.allIds ?? [] : pastSeasonTickets?.allIds ?? [];
    const ticketsData = orders?.allIds ?? [];

    const seasonSection = seasonData.length ? [{ id: 'season', title: t('Season tickets'), data: seasonData }] : [];

    const ticketsSection = [{ id: 'tickets', title: t('Tickets'), data: ticketsData }];

    return [...seasonSection, ...ticketsSection];
  }, [selectedMode, seasonTickets, pastSeasonTickets, orders, t]);

  const totalItems = sections.reduce((sum, s) => sum + (s.data?.length ?? 0), 0);

  if (!isLoading && !mobile) {
    return (
      <Container>
        <Header title="Orders" canGoBack={false} isLoading={false} />
        <OrdersSwitch
          selectedMode={selectedMode}
          onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
          onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
          isLoading={false}
        />
        <Error
          title={t('Mobile number missing')}
          subtitle={t('To view your orders, add to your profile the mobile number used to book your tickets.')}
          label={t('Go to profile')}
          onPressTryAgain={() => navigation.navigate('ProfileStack', { screen: PROFILE_ROUTES.MY_PROFILE })}
        />
      </Container>
    );
  }

  if (isError || ordersError) {
    return (
      <Container>
        <Header title="Orders" canGoBack={false} isLoading={false} />
        <OrdersSwitch
          selectedMode={selectedMode}
          onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
          onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
          isLoading={false}
        />
        <Error title={t('Something went wrong.')} label={t('Reload your orders')} onPressTryAgain={onRefresh} />
      </Container>
    );
  }

  return (
    <Container>
      <Header title={t('Orders')} canGoBack={false} isLoading={isLoading && orders.allIds.length === 0} />
      <OrdersSwitch
        selectedMode={selectedMode}
        onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
        onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
        isLoading={isLoading && orders.allIds.length === 0}
      />
      <Spacer spacing={16} />
      {isLoading ? (
        <Loader />
      ) : totalItems === 0 ? (
        <OrdersEmptyState selected={selectedMode.toLowerCase()} />
      ) : (
        <SectionList
          key={`orders-${selectedMode}-${totalItems}`} // forces remount when switching modes or counts change
          style={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          sections={[
            ...((selectedMode === ORDER_TYPES.ACTIVE ? hasSeasonActive : false)
              ? [
                  {
                    id: 1,
                    title: t('Season tickets'),
                    length: response?.pagination.seasonOrderCount,
                    data:
                      selectedMode === ORDER_TYPES.ACTIVE
                        ? seasonTickets?.allIds || []
                        : pastSeasonTickets?.allIds || [],
                  },
                ]
              : []),
            {
              id: 2,
              title: t('Tickets'),
              length: orders?.allIds?.length,
              data: orders?.allIds || [],
            },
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
