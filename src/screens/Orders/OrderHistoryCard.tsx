import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import dayjs from 'dayjs';
import { useNavigation } from '@react-navigation/native';

import OrderStatus from './OrderStatus';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import OrderDetails from './OrderDetails';
import OrderHeader from './OrderHeader';
import TitleRow from './TitleRow';
import CompanyLogo from './CompanyLogo';

import { Theme } from '@theme';
import { ORDER_STATUS, ORDER_TYPE } from '../../constants/orders';
import { useOrdersStore } from '@store';

type OrderHistoryCardProps = {
  orderId: string;
};

const OrderHistoryCard = (props: OrderHistoryCardProps) => {
  const { orderId } = props;
  const formatDate = (date, format) => dayjs(date).format(format);
  const navigation = useNavigation();
  const { setSelecteOrderUrl } = useOrdersStore();

  const orders = {
    byId: {
      '8735033840': {
        id: '8735033840',
        type: ORDER_TYPE.ENTERTAINMENT,
        status: ORDER_STATUS.PENDING,
        tickets: 1,
        products: 0,
        imageUrl: 'https://www.more.com/getattachment/AB31EAEB-4A64-494D-83E3-4DD1A31E08BB',
        title: 'EJEKT FESTIVAL 2024 | MANESKIN',
        date: '2024-07-23T16:00:00',
        venue: 'OAKA - P5, Μαρούσι',
        isSeasonTicket: false,
        orderHistoryPath: 'https://www.more.com/el/order-details/d404a3a2-4e1a-47fa-b158-f1f5604497cd/',
      },
      '1382345757': {
        id: '1382345757',
        type: ORDER_TYPE.FERRY,
        status: ORDER_STATUS.CANCELLED,
        outboundDeparturePort: 'PIR',
        inboundDeparturePort: '',
        outboundArrivalPort: 'AEG',
        inboundArrivalPort: '',
        outboundDepartureName: 'Piraeus',
        inboundDepartureName: '',
        outboundArrivalName: 'Aegina',
        inboundArrivalName: '',
        outboundDepartureDate: '2024-09-12T08:00:00',
        inboundDepartureDate: '0001-01-01T00:00:00',
        passengers: 1,
        vehicles: 2,
        outboundCompanyName: 'Aegean Flying Dolphins',
        outboundCompanyCode: 'AGD',
        inboundCompanyName: '',
        inboundCompanyCode: '',
        orderHistoryPath: 'https://travel.more.com/order-history/?g=ca222686-5c18-4214-8ef2-6ba059ad34a2',
        isCancelled: true,
        dateCreated: '2024-07-15T14:56:03',
      },
      '7523707750': {
        id: '7523707750',
        type: ORDER_TYPE.FERRY,
        status: ORDER_STATUS.COMPLETED,
        outboundDeparturePort: 'PIR',
        inboundDeparturePort: 'AEG',
        outboundArrivalPort: 'AEG',
        inboundArrivalPort: 'PIR',
        outboundDepartureName: 'Piraeus',
        inboundDepartureName: 'Aegina',
        outboundArrivalName: 'Aegina',
        inboundArrivalName: 'Piraeus',
        outboundDepartureDate: '2025-02-27T06:30:00',
        inboundDepartureDate: '2025-03-02T09:50:00',
        passengers: 2,
        vehicles: 0,
        outboundCompanyName: 'Blue Star Ferries',
        outboundCompanyCode: 'ATC',
        inboundCompanyName: 'Blue Star Ferries',
        inboundCompanyCode: 'ATC',
        orderHistoryPath: 'https://travel.more.com/order-history/?g=3d699808-f138-4d7a-b78e-32874ec728c2',
        isCancelled: true,
        dateCreated: '2024-12-10T11:05:19',
      },
    },
    allIds: ['8735033840', '1382345757', '7523707750'],
  };

  const order = useMemo(() => orders.byId[orderId] || null, [orderId]);
  if (!order) return null;

  const hasProducts = order.products > 0;
  const hasVehicles = order.vehicles > 0;

  const orderDetails = {
    [ORDER_TYPE.FERRY]: {
      tickets: order.passengers,
      icon: order.passengers > 1 ? 'multiple-passengers' : 'profile-profile',
      hasExtraIcon: hasVehicles,
      extraIcon: 'car',
      extraInfo: order.vehicles,
      title: <TitleRow from={order.outboundDepartureName} to={order.outboundArrivalName} />,
      imageComponent: <CompanyLogo companyCode={order.outboundCompanyCode} />,
      horizontalSpacer: 16,
      verticalSpacer: 4,
      dateIcon: 'calendar',
      date: dayjs(order.outboundDepartureDate).format('D MMM YYYY, HH:mm'),
      companyName: order.outboundCompanyName,
      companyIcon: 'boat-front',
      secondary: order.inboundDeparturePort && {
        title: <TitleRow from={order.inboundDepartureName} to={order.inboundArrivalName} />,
        imageComponent:
          order.outboundCompanyCode === order.inboundCompanyCode ? (
            <View style={styles.smallImage} />
          ) : (
            <CompanyLogo companyCode={order.inboundCompanyCode} />
          ),
        date: formatDate(order.inboundDepartureDate, 'D MMM YYYY, HH:mm'),
        companyName: order.inboundCompanyName,
        horizontalSpacer: 16,
        verticalSpacer: 4,
        dateIcon: 'calendar',
        companyIcon: 'boat-front',
      },
    },
    [ORDER_TYPE.ENTERTAINMENT]: {
      tickets: order.tickets,
      icon: order.tickets > 1 ? 'multiple-tickets' : 'profile-ticket',
      hasExtraIcon: hasProducts,
      extraIcon: 'product',
      extraInfo: order.products,
      title: <Text style={styles.title}>{order.title}</Text>,
      imageComponent: <FastImage source={{ uri: order.imageUrl }} style={styles.image} />,
      horizontalSpacer: 8,
      verticalSpacer: 8,
      dateIcon: 'calendar',
      date: dayjs(order.date).format('D MMM YYYY'),
      companyIcon: 'location-marker',
      companyName: order.venue,
    },
  };

  const orderType = orderDetails[order.type];

  const onPressHandler = () => {
    setSelecteOrderUrl(order.orderHistoryPath);
    navigation.navigate('OrderDetails');
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPressHandler}>
      <OrderStatus status={order.status} />
      <OrderHeader id={orderId} {...orderType} />
      <Spacer spacing={16} />
      <Divider />
      <Spacer spacing={16} />
      <OrderDetails {...orderType} />
      {order.type === ORDER_TYPE.FERRY && orderType.secondary ? (
        <>
          <Spacer spacing={16} />
          <OrderDetails {...orderType.secondary} />
        </>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 16,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
  image: {
    height: 96,
    width: 96,
    borderRadius: 8,
  },
  smallImage: {
    height: 76,
    width: 76,
    borderRadius: 8,
    overflow: 'hidden',
  },
});

export default OrderHistoryCard;
