import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useMutation, useQuery } from '@tanstack/react-query';

import { GetAll, getAll, getCount } from '../../../api/notifications';
import { mapNotificationData } from '../../../mappings/getNotifications';
import { useNotificationsStore } from '@store';

import Header from '../Header';
import Container from '@components/Container';
import NotificationsSkeleton from './NotificationsSkeleton';
import NotificationsCard from './NotificationsCard';

import { Theme } from '@theme';
import NotificationsEmptyState from './NotificationsEmptyState';
import { ActionSheetRef } from 'react-native-actions-sheet';
import NotificationSheet from './NotificationSheet';

const Notifications = ({ route }) => {
  const t = useT();
  const { notificationId, notifications, setNotifications, setUnreadNotifications } = useNotificationsStore();
  const { goBackDestination } = route.params || {};
  const notificationRef = useRef<ActionSheetRef>(null);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const {
    isLoading, // true only on the very first load
    isFetching, // true on background refetches too
    refetch,
  } = useQuery({
    queryKey: ['notifications', notificationId],
    queryFn: () => getAll({ userId: notificationId }),
    enabled: !!notificationId,
    staleTime: 60_000, // avoid aggressive refetching when navigating back
    onSuccess: (data: GetAll) => setNotifications(mapNotificationData(data?.notifications)),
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

  useEffect(() => {
    Intercom.setLauncherVisibility(Visibility.GONE);
    //on umount get the updated notifications count in case the user opened a notification
    return () => getNotificationsCount({ userId: notificationId });
  }, []);

  const onDismissNotificationSheet = () => {
    setSelectedNotification(null);
    notificationRef.current?.hide();
  };

  const onNotificationPress = (id: number) => {
    setSelectedNotification(id);
    notificationRef.current?.show();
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
          ListEmptyComponent={EmptyState}
          refreshControl={<RefreshControl refreshing={isFetching && hasData} onRefresh={refetch} />}
        />
      )}
      <NotificationSheet
        notificationId={selectedNotification}
        ref={notificationRef}
        onDismiss={onDismissNotificationSheet}
      />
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
