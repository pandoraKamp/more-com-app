import React, { useCallback, useEffect, useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useFocusEffect } from '@react-navigation/native';
import { useMutation } from '@tanstack/react-query';

import { GetAll, getAll, getCount } from '../../../api/notifications';
import { mapNotificationData } from '../../../mappings/getNotifications';
import { useNotificationsStore, useAuthStore } from '@store';

import Header from '../Header';
import Container from '@components/Container';
import NotificationsSkeleton from './NotificationsSkeleton';
import NotificationsCard from './NotificationsCard';

import { Theme } from '@theme';
import NotificationsEmptyState from './NotificationsEmptyState';

import { PROFILE_ROUTES } from '../../../constants/routes';

const Notifications = ({ route, navigation }) => {
  const t = useT();
  const { isAuthenticated } = useAuthStore();
  const {
    notificationId,
    visitorNotificationId,
    notifications,
    setNotifications,
    setUnreadNotifications,
    guestLastMenuOpenedAt,
    setGuestLastMenuOpenedAt,
    guestReadNotificationIds,
  } = useNotificationsStore();
  const { goBackDestination } = route.params || {};

  const { mutate: fetchNotifications, isPending: isLoading } = useMutation({
    mutationFn: () => getAll({ userId: notificationId ?? visitorNotificationId }) as Promise<GetAll>,
    onSuccess: (data: GetAll) => {
      const mappedData = mapNotificationData(data?.notifications, {
        isGuest: !isAuthenticated,
        guestReadNotificationIds,
      });
      setNotifications(mappedData as any);
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  
  const { mutate: getNotificationsCount } = useMutation({
    mutationFn: getCount,
    onSuccess: (result: string) => {
      setUnreadNotifications(result?.unreadCount);
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  
    useFocusEffect(
      useCallback(() => {
        if (notificationId ?? visitorNotificationId) {
          fetchNotifications();
          // For guests, update the lastMenuOpenedAt timestamp when opening the notifications menu
          if (!isAuthenticated) {
            setGuestLastMenuOpenedAt(new Date().toISOString());
          }
        }
      }, [notificationId, visitorNotificationId, fetchNotifications, isAuthenticated, setGuestLastMenuOpenedAt]),
    );

  useEffect(() => {
    // On unmount get the updated notifications count in case the user opened a notification
    return () => {
      const userId = notificationId ?? visitorNotificationId;
      if (userId) {
        getNotificationsCount({
          userId,
          lastMenuOpenedAt: isAuthenticated ? undefined : guestLastMenuOpenedAt,
        });
      }
    };
  }, [isAuthenticated, guestLastMenuOpenedAt]);

  const onNotificationPress = (id: number) => {
    navigation.navigate(PROFILE_ROUTES.NOTIFICATION_DETAILS, { notificationId: id });
  };

  const renderItem = useMemo(
    () =>
      ({ item, index }: { item: number; index: number }) => {
        const notification = notifications.byId[item];
        return (
          <View
            style={[
              styles.container,
              index === 0 ? styles.top : {},
              index === notifications.ids.length - 1 ? styles.bottom : {},
            ]}
          >
            <NotificationsCard
              id={item}
              imageUrl={notification.content?.previewImageUrl}
              title={notification.content?.title}
              subtitle={notification.content?.body}
              isLoading={false}
              url={notification.buttonUrl}
              read={notification.read}
              date={notification.dateSent}
              onPress={() => onNotificationPress(item)}
            />
          </View>
        );
      },
    [notifications, isLoading],
  );

  const Separator = useMemo(
    () => () => {
      return <View style={{ backgroundColor: Theme.colors.white, height: 8 }} />;
    },
    [],
  );

  const EmptyState = useMemo(() => () => <NotificationsEmptyState />, []);

  const hasData = !!notifications?.ids?.length;
  const showSkeleton = isLoading && !hasData;

  if (!showSkeleton && notifications?.ids?.length === 0) {
    return <NotificationsEmptyState />;
  }

  return (
    <Container>
      <Header title={t('Notifications')} canGoBack={true} goBackDestination={goBackDestination} />
      {showSkeleton ? (
        <NotificationsSkeleton />
      ) : (
        <FlatList
          showsVerticalScrollIndicator={false}
          keyExtractor={(item) => item?.toString()}
          data={notifications?.ids}
          renderItem={renderItem}
          ItemSeparatorComponent={Separator}
          refreshControl={<RefreshControl refreshing={isLoading && !hasData} onRefresh={fetchNotifications} />}
        />
      )}
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
    backgroundColor: Theme.colors.white,
  },
  top: { borderTopRightRadius: 8, borderTopLeftRadius: 8, paddingTop: 8 },
  bottom: { borderBottomRightRadius: 8, borderBottomLeftRadius: 8, paddingBottom: 8 },
});

export default Notifications;
