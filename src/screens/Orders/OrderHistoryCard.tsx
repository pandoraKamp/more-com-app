import React, { useMemo } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Config from 'react-native-config';
import dayjs from 'dayjs';

import { useOrdersStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import OrderDetails from './OrderDetails';
import OrderHeader from './OrderHeader';
import TitleRow from './TitleRow';
import CompanyLogo from './CompanyLogo';

import { Theme } from '@theme';
import { ORDER_TYPE } from '../../constants/orders';
import { EntertainmentOrder, Entity, FerryOrder } from '../../types/orders';
import { COMMON_ROUTES, SHARE_ROUTES } from '../../constants/routes';
import { getSharedShareId } from '../../helpers/ticketShareRules';

type OrderHistoryCardProps = {
  orderId: string;
  orders: Entity<FerryOrder | EntertainmentOrder>;
};

const OrderHistoryCard = (props: OrderHistoryCardProps) => {
  const { orderId, orders } = props;
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const placeholderImage = require('../../../assets/images/placeholder.png');
  const { selectedLanguage, setCurrentUrl } = useUserStore();
  const selectedCode = useMemo(() => selectedLanguage.code, [selectedLanguage]);
  const setContentId = useOrdersStore()?.setContentId;
  const order = useMemo(() => orders.byId[orderId] || null, [orders, orderId]);
  if (!order) return null;
  const language = useUserStore.getState().selectedLanguage.code;
  const formatDate = (date: string, format: string) => dayjs(date).locale(language).format(format);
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
      dateIcon: 'calendar',
      date: formatDate(order.outboundDepartureDate, 'D MMM YYYY, HH:mm'),
      companyName: order.outboundCompanyName,
      companyIcon: 'boat_front',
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
        companyIcon: 'boat_front',
      },
    },
    [ORDER_TYPE.ENTERTAINMENT]: {
      tickets: order.tickets,
      icon: order.tickets > 1 ? 'multiple-tickets' : 'profile-ticket',
      hasExtraIcon: hasProducts,
      extraIcon: 'product1',
      extraInfo: order.products,
      title: (
        <Text style={styles.title} numberOfLines={2}>
          {order.title}
        </Text>
      ),
      imageComponent: order.imageUrl ? (
        <FastImage source={{ uri: order.imageUrl }} defaultSource={placeholderImage} style={styles.image} />
      ) : (
        <FastImage source={placeholderImage} style={styles.image} />
      ),
      horizontalSpacer: 8,
      dateIcon: 'calendar',
      date: formatDate(order.eventDate, 'D MMM YYYY, HH:mm'),
      companyIcon: 'location-marker',
      companyName: order.venue,
    },
  };

  const orderType = orderDetails[order.type];

  const onPressHandler = () => {
    if (order.type === ORDER_TYPE.ENTERTAINMENT) {
      const shareId = order.isShared ? getSharedShareId(order.orderHistoryPath) : null;
      if (shareId) return navigation.navigate(SHARE_ROUTES.SHARED_ORDER, { shareId });
      // Extract contentId from orderHistoryPath (e.g., /order-details/abc-123)
      const orderIdMatch = order.orderHistoryPath.match(/order-details\/([^&]+)/);
      const contentId = orderIdMatch ? orderIdMatch[1] : null;

      if (contentId) {
        // Navigate to native order details screen
        setContentId(contentId);
        navigation.navigate(COMMON_ROUTES.ORDER_DETAILS, { contentId });
      } else {
        // Fallback to WebView if contentId extraction fails
        setCurrentUrl(`${Config.MINI_SITE_URL}/${selectedCode}${order.orderHistoryPath}`);
        navigation.navigate('OrderDetails');
      }
    } else if (order.type === ORDER_TYPE.FERRY) {
      Linking.openURL(`${'https://travel.more.com/'}/${selectedCode}/${order.orderHistoryPath}`);
    }
  };

  // A shared row's list key is shared:<shareId>; the card prints the real order number (D11)
  const headerId = order.isShared ? order.id : orderId;
  const sharedBy = order.isShared ? order.sharedBy : undefined;

  return (
    <TouchableOpacity style={styles.container} onPress={onPressHandler}>
      <OrderHeader id={headerId} sharedBy={sharedBy} status={order?.status} {...orderType} />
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
    flex: 1,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  image: {
    height: 84,
    width: 84,
    borderRadius: 4,
  },
  smallImage: {
    height: 76,
    width: 76,
    borderRadius: 4,
  },
});

export default OrderHistoryCard;
