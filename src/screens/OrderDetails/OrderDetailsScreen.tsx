import React from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';

import {
  getEventProperties,
  getOrderDetails,
  getOrderPayment,
  getOrderProducts,
  getOrderStatus,
  getOrderTickets,
  getProducers,
  getStreamingInfo,
} from '@api';
import {
  mapOrderDetails,
  mapOrderTickets,
  mapOrderProducts,
  mapOrderPayment,
  mapStreamingInfo,
  mapOrderStatus,
  mapOrderProducersInfo,
  mapEventProperties,
} from '../../mappings/getOrderDetails';
import { useOrdersStore } from '@store';
import { shareOrder } from '@utils/orderDetailsHelpers';

import Spacer from '@components/Spacer';
import OrderDetails from './OrderDetails';
import Container from '@components/Container';
import TicketCarousel from './TicketCarousel';
import ProductCarousel from './ProductCarousel';
import PendingWarning from './PendingWarning';
import ServiceFeeWarning from './ServiceFeeWarning';
import OrderDetailsHeader from './OrderDetailsHeader';
import StreamingSection from './StreamingSection';
import MoreInfoSection from './MoreInfoSection';
import DelayedTicketDeliveryWarning from './DelayedTicketDeliveryWarning';

import { ORDER_STATUS } from '../../constants/orderDetails';

const OrderDetailsScreen = () => {
  const route = useRoute();
  const { contentId } = route.params as { contentId: string };
  const orderDetails = useOrdersStore()?.orderDetails;
  const orderTickets = useOrdersStore()?.orderTickets;
  const orderProducts = useOrdersStore()?.orderProducts;
  const isPending = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.PENDING;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;
  const isUnpaidServiceFee = useOrdersStore()?.orderDetails?.isUnpaidServiceFee;
  const isSteaming = useOrdersStore()?.orderDetails?.isStreaming;
  const hasDelayedTicketDelivery = useOrdersStore()?.eventProperties?.ticketDeliveryDelay ?? false;
  // Get store setters
  const {
    setOrderDetails,
    setOrderTickets,
    setOrderProducts,
    setOrderPayment,
    setOrderStreamingVideo,
    setOrderStatus,
    setOrderProducers,
    setEventProperties,
  } = useOrdersStore();

  const { isLoading, isError, error } = useQuery({
    queryKey: ['orderDetails', contentId],
    queryFn: () => getOrderDetails(contentId),
    select: mapOrderDetails,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderDetails(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['orderTickets', contentId],
    queryFn: () => getOrderTickets(contentId),
    select: mapOrderTickets,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderTickets(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['orderProducts', contentId],
    queryFn: () => getOrderProducts(contentId),
    select: mapOrderProducts,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderProducts(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['streamingInfo', contentId],
    queryFn: () => getStreamingInfo(contentId),
    select: mapStreamingInfo,
    enabled: !!contentId && orderDetails?.isStreaming,
    retry: 2,
    onSuccess: (data) => {
      setOrderStreamingVideo(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['orderStatus', contentId],
    queryFn: () => getOrderStatus(contentId),
    select: mapOrderStatus,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderStatus(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['orderPayment', contentId],
    queryFn: () => getOrderPayment(contentId),
    select: mapOrderPayment,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderPayment(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['orderProducers', orderDetails?.eventGroupCode, orderDetails?.producerId],
    queryFn: () => getProducers(orderDetails?.eventGroupCode, orderDetails?.producerId),
    select: mapOrderProducersInfo,
    enabled: !!orderDetails?.eventGroupCode && !!orderDetails?.producerId,
    retry: 2,
    onSuccess: (data) => {
      setOrderProducers(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['eventProperties', orderDetails?.eventId],
    queryFn: () => getEventProperties(orderDetails?.eventId),
    select: mapEventProperties,
    enabled: !!orderDetails?.eventId,
    retry: 2,
    onSuccess: (data) => {
      setEventProperties(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const handleShare = () => {
    shareOrder(orderDetails, orderTickets || []);
  };

  return (
    <Container hasHorizontalPadding={false}>
      <OrderDetailsHeader title={orderDetails?.eventName} rightIconOnPress={handleShare} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <OrderDetails />
        <Spacer spacing={24} />
        {isSteaming && !isCancelled ? <StreamingSection /> : null}
        {isUnpaidServiceFee ? <ServiceFeeWarning /> : null}
        {isPending ? <PendingWarning /> : null}
        {hasDelayedTicketDelivery && !isCancelled && !isPending ? <DelayedTicketDeliveryWarning /> : null}
        {orderTickets && orderTickets.length > 0 && <TicketCarousel tickets={orderTickets} />}
        {orderProducts && orderProducts.length > 0 && <ProductCarousel products={orderProducts} />}
        <Spacer spacing={24} />
        <MoreInfoSection />
        <Spacer spacing={56} />
      </ScrollView>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default OrderDetailsScreen;
