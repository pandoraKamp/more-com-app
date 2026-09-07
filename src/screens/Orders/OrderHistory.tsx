import React, { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SectionList, Text, StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';

import { useOrdersStore, useUserStore } from '@store';
import { fetchUser, getOrders, linkUnregistered } from '@api';
import { mapOrderHistory } from '../../mappings/getOrderHistory';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';
import { sortOrdersByEventDate } from '../../utils/orderSortingHelpers';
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
import { PROFILE_ROUTES, TAB_ROUTES } from '../../constants/routes';

const OrderHistory = ({ navigation }) => {
  const t = useT();
  const { setUser, user } = useUserStore();
  const [selectedMode, setSelectedMode] = useState(ORDER_TYPES.ACTIVE);
  const { activeTickets, setActiveTickets, pastTickets, setPastTickets, seasonTickets, setSeasonTickets } =
    useOrdersStore();
  const [hasSeasonActive, setHasSeasonActive] = useState(seasonTickets.allIds.length > 0);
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

  const { mutate: fetchUserMutation, isPending: isUserLoading } = useMutation({
    mutationFn: fetchUser,
    onSuccess: (data) => {
      setUser(data);
    },
  });

  const {
    mutate: linkUnregisteredMutation,
    isError,
    isPending: linkLoading,
    reset: resetLinkError,
  } = useMutation({
    mutationFn: linkUnregistered,
  });

  useEffect(() => {
    if (!user?.id) {
      fetchUserMutation();
    }
    if (mobile) {
      linkUnregisteredMutation();
    }
  }, [user?.id, mobile, fetchUserMutation, linkUnregisteredMutation]);

  const {
    mutate: fetchOrders,
    mutateAsync: fetchOrdersAsync, // for pull-to-refresh
    isError: ordersError,
    isPending: ordersLoading,
    reset: resetOrdersError,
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
        setHasSeasonActive(data?.pagination?.hasSeason === true);
      }

      const prev = isPast ? pastTickets : activeTickets;

      // Smart merge strategy:
      // - On page 1: Use fresh data from server as source of truth
      // - On page > 1: Keep existing data and add new page data, then sort by date
      // This ensures status updates and active/past transitions are reflected
      let merged;
      if (page === 1) {
        merged = {
          // Page 1: Use fresh server data (already sorted by API)
          byId: mappedData.regularOrders.byId,
          allIds: mappedData.regularOrders.allIds,
        };
      } else {
        // Page > 1: Merge with existing data and sort by date
        const mergedById = { ...prev.byId, ...mappedData.regularOrders.byId };
        const mergedIds = [...new Set([...prev.allIds, ...mappedData.regularOrders.allIds])];

        // Sort by eventDate using shared helper
        const sortedIds = sortOrdersByEventDate(mergedIds, mergedById, isPast);

        merged = {
          byId: mergedById,
          allIds: sortedIds,
        };
      }

      if (isPast) {
        // For past orders: regularOrders already contains ALL tickets (season + regular)
        setPastTickets(merged as any);
      } else {
        // For active orders: set regular tickets and season tickets separately
        setActiveTickets(merged as any);

        // Handle season tickets separately for active orders
        if (mappedData.seasonTickets.allIds.length > 0) {
          let seasonMerged;
          if (page === 1) {
            seasonMerged = {
              // Page 1: Use fresh server data (already sorted by API)
              byId: mappedData.seasonTickets.byId,
              allIds: mappedData.seasonTickets.allIds,
            };
          } else {
            // Page > 1: Merge with existing and sort by date
            const mergedById = { ...seasonTickets.byId, ...mappedData.seasonTickets.byId };
            const mergedIds = [...new Set([...seasonTickets.allIds, ...mappedData.seasonTickets.allIds])];

            // Sort by eventDate using shared helper
            const sortedIds = sortOrdersByEventDate(mergedIds, mergedById, isPast);

            seasonMerged = {
              byId: mergedById,
              allIds: sortedIds,
            };
          }
          setSeasonTickets(seasonMerged as any);
        } else if (page === 1) {
          // If no season tickets on page 1, clear them
          setSeasonTickets({ byId: {}, allIds: [] } as any);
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

  // Track if this is the initial mount
  const isInitialMount = useRef(true);

  // Fetch orders on initial mount or when no data exists
  // Skip fetch when returning from OrderDetails to preserve scroll position and paginated data
  useFocusEffect(
    useCallback(() => {
      fetchUserMutation();

      if (mobile) {
        const hasExistingData = activeTickets.allIds.length > 0 || seasonTickets.allIds.length > 0;

        if (isInitialMount.current || !hasExistingData) {
          // Initial load or no data - fetch page 1
          fetchOrders({ isPast: false, page: 1 });
          isInitialMount.current = false;
        }
        // When returning from OrderDetails with existing data, skip fetch to preserve pagination
      }
    }, [mobile, activeTickets.allIds.length, seasonTickets.allIds.length, fetchUserMutation]),
  );

  const isInitialLoading =
    (isUserLoading || linkLoading || ordersLoading) && orders.allIds.length === 0 && seasonTickets.allIds.length === 0;
  const noData =
    selectedMode === ORDER_TYPES.ACTIVE
      ? hasSeasonActive
        ? seasonTickets.allIds.length === 0 && activeTickets.allIds.length === 0
        : activeTickets.allIds.length === 0
      : pastTickets.allIds.length === 0;

  // Only show skeleton when there's no persisted data for the current tab
  // (This happens on initial load, not during pagination/refresh)
  const hasPersistedData =
    selectedMode === ORDER_TYPES.ACTIVE
      ? activeTickets.allIds.length > 0 || seasonTickets.allIds.length > 0
      : pastTickets.allIds.length > 0;
  const tabLoading = linkLoading && !hasPersistedData;

  const fetchMoreOrders = () => {
    if (!hasMore || ordersLoading || refreshing) return;
    const nextPage = currentPage + 1;
    fetchOrders({
      isPast: selectedMode === ORDER_TYPES.PAST,
      page: nextPage,
    });
  };

  // PULL TO REFRESH / RETRY FROM ERROR
  const onRefresh = useCallback(async () => {
    // Reset error states before retrying (fixes CTA not working on error page)
    resetLinkError();
    resetOrdersError();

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
  }, [selectedMode, fetchOrdersAsync, resetLinkError, resetOrdersError]);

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

  const keyExtractor = useCallback((item: string, index: number) => `order-${item}-${index}`, []);

  // Memoize extraData to prevent unnecessary re-renders
  const listExtraData = useMemo(
    () => ({ orders: orders.byId, season: seasonTickets.byId }),
    [orders.byId, seasonTickets.byId],
  );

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

  // Minimal footer for pagination - just spacing, no skeletons for already-fetched orders
  const PaginationFooter = useMemo(() => () => <Spacer spacing={tabBarHeight + 74} />, [tabBarHeight]);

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
          onPressTryAgain={() => safeNavigate(navigation, TAB_ROUTES.PROFILE_STACK, { screen: PROFILE_ROUTES.MY_PROFILE })}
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
      <Spacer spacing={24} />
      <Text style={styles.title} numberOfLines={1}>
        {t('Orders')}
      </Text>
      <Spacer spacing={24} />
      <OrdersSwitch
        selectedMode={selectedMode}
        onPastPress={() => onSwitchPress(ORDER_TYPES.PAST)}
        onActivePress={() => onSwitchPress(ORDER_TYPES.ACTIVE)}
        isLoading={isInitialLoading}
      />
      <Spacer spacing={16} />
      {isInitialLoading ? (
        <Loader />
      ) : noData && !ordersLoading && !isUserLoading && !linkLoading ? (
        <OrdersEmptyState selected={selectedMode.toLowerCase()} onPress={onRefresh} />
      ) : (
        <SafeView style={{ flex: 1 }}>
          <SectionList
            key={`orders-${selectedMode}`} // only remount when switching modes, not on pagination
            keyExtractor={keyExtractor}
            extraData={listExtraData} // re-render items when order data changes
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
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  wrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
});

export default OrderHistory;
