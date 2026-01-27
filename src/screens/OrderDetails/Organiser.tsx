import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useT } from '@transifex/react';

import { useOrdersStore } from '@store';
import { getProducers } from '@api';
import { mapOrderProducersInfo } from '../../mappings/getOrderDetails';

import Spacer from '@components/Spacer';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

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

  const handleSendEmail = async () => {
    if (!organiser?.email) {
      return;
    }
    const url = `mailto:${organiser.email}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  const handleCallProducer = async () => {
    if (!organiser?.phone) {
      return;
    }
    const url = `tel:${organiser.phone}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  return (
    <View>
      <Text style={styles.semiboldText}>{t('Organiser')}</Text>
      <Spacer spacing={16} />
      <View style={styles.sectionContainer}>
        <Text style={styles.normalText}>{organiser?.name}</Text>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Address')}</Text>
          <Spacer spacing={4} horizontal />
          <Text style={styles.normalText}>{`${organiser?.address}, ${organiser?.city}, ${organiser?.postalCode}`}</Text>
        </View>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Email')}</Text>
          <Spacer spacing={4} horizontal />
          <Pressable onPress={handleSendEmail}>
            {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.linkText}>{organiser?.email}</Text>}
          </Pressable>
        </View>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Tel')}</Text>
          <Spacer spacing={4} horizontal />
          <Pressable onPress={handleCallProducer}>
            {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.linkText}>{organiser?.phone}</Text>}
          </Pressable>
        </View>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Tax ID')}</Text>
          <Spacer spacing={4} horizontal />
          <Text style={styles.normalText}>{organiser?.fiscalCode}</Text>
        </View>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Tax office')}</Text>
          <Spacer spacing={4} horizontal />
          <Text style={styles.normalText}>{organiser?.fiscalOffice}</Text>
        </View>
      </View>
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  simpleRow: {
    flexDirection: 'row',
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    flexShrink: 1,
  },
  titleText: {
    color: Theme.colors.grey[700],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  linkText: {
    color: Theme.colors.purple[800],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  pressedText: {
    color: Theme.colors.purple[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  sectionContainer: {
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
  },
});

export default Organiser;
