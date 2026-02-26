import React, { useCallback, useMemo, useState } from 'react';
import { SectionList, Text, StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';

import { useOrdersStore, useUserStore } from '@store';
import { fetchUser, getOrders, linkUnregistered } from '@api';
import { mapOrderHistory } from '../../mappings/getOrderHistory';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';
import { safeNavigate } from '../../helpers/safeNavigation';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';
import Spacer from '@components/Spacer';
import OrdersEmptyState from './OrdersEmptyState';
import OrderHistoryCard from './OrderHistoryCard';
import OrderHistorySkeleton from './OrderHistorySkeleton';
import Error from '@components/errorHandling/Error';
import SafeView from '@components/SafeView';

import { Theme } from '@theme';
import { ORDER_TYPES } from '../../constants/orders';
import { PROFILE_ROUTES } from '../../constants/routes';

const OrderHistory = ({ navigation }) => {
  const t = useT();
  const { setUser, user } = useUserStore();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);
  const { activeTickets, setActiveTickets, pastTickets, setPastTickets, seasonTickets, setSeasonTickets } =
    useOrdersStore();
  const [hasSeasonActive, setHasSeasonActive] = useState(false);
  const [activePage, setActivePage] = useState(1);
  const [pastPage, setPastPage] = useState(1);
  const [activeHasMore, setActiveHasMore] = useState(false);
  const [pastHasMore, setPastHasMore] = useState(false);
  const [activeResponse, setActiveResponse] = useState<any>(null);
  const [pastResponse, setPastResponse] = useState<any>(null);
  const tabBarHeight = useBottomTabBarHeight();

  const currentPage = selectedMode === ORDER_TYPES.ACTIVE ? activePage : pastPage;
  const hasMore = selectedMode === ORDER_TYPES.ACTIVE ? activeHasMore : pastHasMore;

  const orders = useMemo(() => {
    return selectedMode === ORDER_TYPES.ACTIVE ? activeTickets : pastTickets;
  }, [selectedMode, activeTickets, pastTickets]);

  // pull-to-refresh flag
  const [refreshing, setRefreshing] = useState(false);
  const [prefix, mobile] = user?.phonenumber?.split(' ') ?? [];

  const { mutate: fetchUserMutation } = useMutation({
    mutationFn: fetchUser,
    onSuccess: (data) => {
      setUser(data);
    },
  });

  const {
    mutate: linkUnregisteredMutation,
    isError,
    isPending: linkLoading,
  } = useMutation({
    mutationFn: linkUnregistered,
  });

  useFocusEffect(
    useCallback(() => {
      if (!user?.id) {
        fetchUserMutation();
      }
      if (mobile) {
        linkUnregisteredMutation();
      }
    }, [user?.id, mobile, fetchUserMutation, linkUnregisteredMutation]),
  );

  const {
    mutate: fetchOrders,
    mutateAsync: fetchOrdersAsync, // for pull-to-refresh
    isError: ordersError,
    isPending: ordersLoading,
  } = useMutation({
    mutationFn: ({ isPast, page }: { isPast: boolean; page: number }) => getOrders({ isPast, page }),
    onSuccess: (data, variables) => {
      const page = variables.page;
      const isPast = variables.isPast;
      const mappedData = mapOrderHistory(data, isPast);

      // Store the response data separately for active and past orders
      if (isPast) {
        setPastResponse(data);
      } else {
        setActiveResponse(data);
        setHasSeasonActive(data?.pagination?.seasonOrderCount > 0);
      }

      const prev = isPast ? pastTickets : activeTickets;

      // Merge regular orders with pagination support
      // Reset on page 1 (e.g., during pull-to-refresh), otherwise merge with existing
      const merged =
        page === 1
          ? mappedData.regularOrders
          : {
              byId: { ...prev.byId, ...mappedData.regularOrders.byId },
              allIds: [...new Set([...prev.allIds, ...mappedData.regularOrders.allIds])],
            };

      if (isPast) {
        // For past orders: regularOrders already contains ALL tickets (season + regular)
        setPastTickets(merged as any);
      } else {
        // For active orders: set regular tickets and season tickets separately
        setActiveTickets(merged as any);

        // Handle season tickets separately for active orders
        if (mappedData.seasonTickets.allIds.length > 0) {
          if (page === 1) {
            setSeasonTickets(mappedData.seasonTickets as any);
          } else {
            setSeasonTickets({
              byId: { ...seasonTickets.byId, ...mappedData.seasonTickets.byId },
              allIds: [...new Set([...seasonTickets.allIds, ...mappedData.seasonTickets.allIds])],
            } as any);
          }
        }
      }

      // Update pagination state for the correct tab
      if (isPast) {
        setPastHasMore(page < data.pagination.maxNumberOfPages);
        setPastPage(page);
      } else {
        setActiveHasMore(page < data.pagination.maxNumberOfPages);
        setActivePage(page);
      }
      // After fetching the first active orders, pre-fetch the first past orders
      if (!isPast && page == 1) {
        fetchOrders({ isPast: true, page: 1 });
      }
    },
    onError: (_, variables) => {
      const page = variables.page;
      const isPast = variables.isPast;
      // After fetching the first active orders, pre-fetch the first past orders
      if (!isPast && page == 1) {
        fetchOrders({ isPast: true, page: 1 });
      }
    },
  });

  // Reset orders every time the tab is focused
  useFocusEffect(
    useCallback(() => {
      if (mobile) {
        // Reset and fetch fresh data when tab becomes active
        fetchOrders({ isPast: false, page: 1 });
      }
    }, [mobile]),
  );

  const isInitialLoading =
    (linkLoading || ordersLoading) &&
    orders.allIds.length === 0 &&
    seasonTickets.allIds.length === 0;
  const noData =
    selectedMode === ORDER_TYPES.ACTIVE
      ? hasSeasonActive
        ? seasonTickets.allIds.length === 0 && activeTickets.allIds.length === 0
        : activeTickets.allIds.length === 0
      : pastTickets.allIds.length === 0;
  const tabLoading = linkLoading || (ordersLoading && noData);

  const fetchMoreOrders = () => {
    if (!hasMore || ordersLoading || refreshing) return;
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
      const isPast = selectedMode === ORDER_TYPES.PAST;
      await fetchOrdersAsync({ isPast, page: 1 });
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

  const renderSeasonItem = useCallback(
    ({ item }: { item: string }) => (
      <OrderHistoryCard orderId={item} orders={seasonTickets || { byId: {}, allIds: [] }} />
    ),
    [seasonTickets],
  );

  const Separator = useCallback(() => <Spacer spacing={8} />, []);
  const SectionSeparator = useCallback(() => <Spacer spacing={16} />, []);
  const Footer = useMemo(() => () => <Spacer spacing={tabBarHeight + 74} />, [tabBarHeight]);

  const renderSectionHeader = useMemo(
    () =>
      ({ title }: { title: string }) => {
        // Only show section headers for ACTIVE mode when there are season tickets
        if (selectedMode === ORDER_TYPES.PAST) return null;
        return hasSeasonActive ? (
          <>
            <Text style={styles.sectionHeader}>{title}</Text>
            <Spacer spacing={8} />
          </>
        ) : null;
      },
    [selectedMode, hasSeasonActive],
  );

  const Loader = () => (
    <SafeView>
      <OrderHistorySkeleton />
      <Spacer spacing={16} />
      <OrderHistorySkeleton />
      <Spacer spacing={16} />
      <OrderHistorySkeleton />
    </SafeView>
  );

  const onSwitchPress = (orderType: string) => {
    setSelectedMode(orderType);
  };

  if (user && !mobile) {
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
          onPressTryAgain={() => safeNavigate(navigation, 'ProfileStack', { screen: PROFILE_ROUTES.MY_PROFILE })}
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

  console.log({hasMore, ordersLoading})

  return (
    <Container>
      <Header title={t('Orders')} canGoBack={false} isLoading={isInitialLoading} />
      <OrdersSwitch
        selectedMode={selectedMode}
        onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
        onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
        isLoading={isInitialLoading}
      />
      <Spacer spacing={16} />
      {tabLoading ? (
        <Loader />
      ) : noData && !ordersLoading ? (
        <OrdersEmptyState selected={selectedMode.toLowerCase()} onPress={onRefresh} />
      ) : (
        <SafeView style={{ flex: 1 }}>
          <SectionList
            key={`orders-${selectedMode}`} // only remount when switching modes, not on pagination
            style={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
            stickySectionHeadersEnabled={false}
            sections={[
              ...(selectedMode === ORDER_TYPES.ACTIVE && hasSeasonActive
                ? [
                    {
                      id: 1,
                      title: t('Season tickets'),
                      length: activeResponse?.pagination?.seasonOrderCount,
                      data: seasonTickets?.allIds || [],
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
            renderSectionFooter={SectionSeparator}
            renderSectionHeader={({ section: { title, length } }) => renderSectionHeader({ title, length })}
            ListEmptyComponent={EmptyState}
            ItemSeparatorComponent={Separator}
            ListFooterComponent={hasMore && ordersLoading ? Loader : Footer}
            onEndReached={fetchMoreOrders}
            onEndReachedThreshold={0.5}
            // Pull-to-refresh
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        </SafeView>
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
  wrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default OrderHistory;
