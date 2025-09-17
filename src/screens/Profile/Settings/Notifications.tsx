import React, { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useQuery } from '@tanstack/react-query';

import { GetAll, getAll } from '../../../api/notifications';
import { mapNotificationData } from '../../../mappings/getNotifications';
import { useNotificationsStore } from '@store';

import Header from '../Header';
import Container from '@components/Container';
import NotificationsSkeleton from './NotificationsSkeleton';
import NotificationsCard from './NotificationsCard';

import { Theme } from '@theme';
import NotificationsEmptyState from './NotificationsEmptyState';

const Notifications = ({ route }) => {
  const t = useT();
  const { notifications, setNotifications } = useNotificationsStore();
  const { goBackDestination } = route.params || {};
  const { isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: getAll,
    retry: 2,
    onSuccess: (data: GetAll) => {
      setNotifications(mapNotificationData(data?.notifications));
    },
  });

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.GONE);
  });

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

  return (
    <Container>
      <Header title={t('Notifications')} canGoBack={true} goBackDestination={goBackDestination} />
      {isLoading ? (
        <NotificationsSkeleton />
      ) : (
        <FlatList
          keyExtractor={(item) => item?.toString()}
          data={notifications?.ids}
          renderItem={renderItem}
          ItemSeparatorComponent={Separator}
          ListEmptyComponent={EmptyState}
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
