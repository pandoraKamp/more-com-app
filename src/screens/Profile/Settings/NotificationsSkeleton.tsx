import { Theme } from '@theme';
import { memo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import NotificationsCard from './NotificationsCard';

const NotificationsSkeleton = memo(() => {
  return (
    <View style={styles.container}>
      <NotificationsCard isLoading={true} />
      <NotificationsCard isLoading={true} />
      <NotificationsCard isLoading={true} />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    padding: 8,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
  },
});

export default NotificationsSkeleton;
