import { StyleSheet, View, Platform } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useT } from '@transifex/react';

import { useOrdersStore } from '@store';
import { getProducers } from '@api';
import { mapOrderProducersInfo } from '../../mappings/getOrderDetails';

import Spacer from '@components/Spacer';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import DrawerContent from './DrawerContent';
import OrganiserInfo from '@components/OrganiserInfo';

import { Theme } from '@theme';
import { OrderDetailsToastTypes } from '../../constants/toast';

const Organiser = ({ onClose }: { onClose: () => void }) => {
  const t = useT();
  const orderDetails = useOrdersStore()?.orderDetails;
  const organiser = useOrdersStore()?.orderProducers;
  const setOrderProducers = useOrdersStore((state) => state.setOrderProducers);

  const { isLoading } = useQuery({
    queryKey: ['orderProducers', orderDetails?.eventGroupCode, orderDetails?.producerId],
    queryFn: () => {
      if (!orderDetails?.eventGroupCode || !orderDetails?.producerId) {
        throw new Error('No producer info');
      }
      return getProducers(orderDetails.eventGroupCode, orderDetails.producerId);
    },
    select: mapOrderProducersInfo,
    enabled: !!orderDetails?.eventGroupCode && !!orderDetails?.producerId && !organiser,
    retry: 2,
    onSuccess: (data) => {
      setOrderProducers(data);
    },
    onError: () => {
      onClose();
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  // Show skeleton while loading
  if (isLoading || !organiser) {
    return (
      <View style={{ width: '100%' }}>
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[300]}
          containerStyle={{ width: '100%' }}
          layout={[{ key: 'title', width: 124, height: 24, marginBottom: 8 }]}
        />
        <Spacer spacing={16} />
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[300]}
          containerStyle={styles.sectionContainer}
          layout={[
            { key: 'name', width: 203, height: 20, marginBottom: 8 },
            { key: 'address', width: '100%', height: 16, marginBottom: 8 },
            { key: 'email', width: '100%', height: 16, marginBottom: 8 },
            { key: 'phone', width: '100%', height: 16, marginBottom: 8 },
            { key: 'tax', width: '100%', height: 16, marginBottom: 8 },
            { key: 'office', width: '100%', height: 16 },
          ]}
        />
        <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
      </View>
    );
  }

  return (
    <DrawerContent title={t('Organiser')}>
      <OrganiserInfo organiser={organiser} />
    </DrawerContent>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
  },
});

export default Organiser;
