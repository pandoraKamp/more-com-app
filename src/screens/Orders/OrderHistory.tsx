import React, { useCallback, useMemo, useState } from 'react';
import { SectionList, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { useOrdersStore, useUserStore } from '@store';
import { fetchUser, getOrders, linkUnregistered } from '@api';
import { mapOrderHistory } from '../../mappings/getOrderHistory';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';

import Header from './Header';
import Container from '@components/Container';
import OrdersSwitch from './OrdersSwitch';
import Spacer from '@components/Spacer';
import OrdersEmptyState from './OrdersEmptyState';
import OrderHistoryCard from './OrderHistoryCard';
import OrderHistorySkeleton from './OrderHistorySkeleton';
import Error from '@components/errorHandling/Error';

import { Theme } from '@theme';
import { ORDER_TYPES } from '../../constants/orders';
import { PROFILE_ROUTES } from '../../constants/routes';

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
  } = useOrdersStore();
  const [hasSeasonActive, setHasSeasonActive] = useState(false);
  const [activePage, setActivePage] = useState(1);
  const [pastPage, setPastPage] = useState(1);
  const [activeHasMore, setActiveHasMore] = useState(false);
  const [pastHasMore, setPastHasMore] = useState(false);
  const [activeHasLoaded, setActiveHasLoaded] = useState(false);
  const [pastHasLoaded, setPastHasLoaded] = useState(false);
  const [hasEverLoaded, setHasEverLoaded] = useState(false); // Track if ANY tab has ever loaded
  const tabBarHeight = useBottomTabBarHeight();

  const currentPage = selectedMode === ORDER_TYPES.ACTIVE ? activePage : pastPage;
  const hasMore = selectedMode === ORDER_TYPES.ACTIVE ? activeHasMore : pastHasMore;

  const orders = useMemo(() => {
    return selectedMode === ORDER_TYPES.ACTIVE ? activeTickets : pastTickets;
  }, [selectedMode, activeTickets, pastTickets]);

  // Loading state for showing card skeletons when switching to unloaded tab
  const [isLoadingTab, setIsLoadingTab] = useState(false);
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

      const prev = isPast ? pastTickets : activeTickets;

      // Merge regular orders with pagination support
      const merged = {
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
          setHasSeasonActive(true);
        }
      }

      setIsLoadingTab(false);
      setHasEverLoaded(true);

      // Update pagination state and loaded flag for the correct tab
      if (isPast) {
        setPastHasMore(page < data.pagination.maxNumberOfPages);
        setPastPage(page);
        setPastHasLoaded(true);
      } else {
        setActiveHasMore(page < data.pagination.maxNumberOfPages);
        setActivePage(page);
        setActiveHasLoaded(true);
      }
    },
    onError: (err) => {
      console.log({ err });
      setIsLoadingTab(false);
    },
  });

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
    ({ item }: { item: string }) => <OrderHistoryCard orderId={item} orders={seasonTickets || { byId: {}, allIds: [] }} />,
    [seasonTickets],
  );

  const Separator = useMemo(() => () => <Spacer spacing={16} />, []);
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

    // Only set loading if we need to fetch data
    if (!hasData) {
      setIsLoadingTab(true);
      fetchOrders({ isPast: orderType === ORDER_TYPES.PAST, page: 1 });
    } else {
      setIsLoadingTab(false); // Ensure loading is false when switching to loaded tab
    }

    setSelectedMode(orderType);
  };

  const sections = useMemo(() => {
    // Only show season section for ACTIVE mode
    const seasonData = selectedMode === ORDER_TYPES.ACTIVE ? seasonTickets?.allIds ?? [] : [];
    const ticketsData = orders?.allIds ?? [];

    const seasonSection = seasonData.length ? [{ id: 'season', title: t('Season tickets'), data: seasonData }] : [];

    const ticketsSection = [{ id: 'tickets', title: t('Tickets'), data: ticketsData }];

    return [...seasonSection, ...ticketsSection];
  }, [selectedMode, seasonTickets, orders, t]);

  const totalItems = sections.reduce((sum, s) => sum + (s.data?.length ?? 0), 0);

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
      <Header title={t('Orders')} canGoBack={false} isLoading={!hasEverLoaded && isLoadingTab} />
      <OrdersSwitch
        selectedMode={selectedMode}
        onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
        onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
        isLoading={!hasEverLoaded && isLoadingTab}
      />
      <Spacer spacing={16} />
      {isLoadingTab && orders.allIds.length === 0 ? (
        <Loader />
      ) : totalItems === 0 ? (
        <OrdersEmptyState selected={selectedMode.toLowerCase()} />
      ) : (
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
                    length: response?.pagination.seasonOrderCount,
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
          renderSectionFooter={Separator}
          renderSectionHeader={({ section: { title, length } }) => renderSectionHeader({ title, length })}
          ListEmptyComponent={EmptyState}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={(hasMore || ordersLoading) ? Loader : Footer}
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
