import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import { useUserStore } from '@store';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import OrderDetails from '@screens/Orders/OrderDetails';

import { Theme } from '@theme';
import type { LinkOrderSummary } from './useLinkOrder';

const placeholderImage = require('../../../assets/images/placeholder.png');

type CountProps = { count: number; icon: string };

const Count = ({ count, icon }: CountProps) => {
  const fontScale = useUserStore((s) => s.fontScale);

  return (
    <View style={styles.count}>
      <Text style={styles.countText}>{count}</Text>
      <Spacer spacing={2} horizontal />
      <MoreIcons name={icon} size={26 * fontScale} color={Theme.colors.purple[500]} />
    </View>
  );
};

const LinkOrderTile = ({ summary }: { summary: LinkOrderSummary }) => {
  const { eventName, imageUrl, displayDate, venueName, ticketsCount, productsCount, amount } = summary;

  const image = imageUrl ? (
    <FastImage source={{ uri: imageUrl }} defaultSource={placeholderImage} style={styles.image} />
  ) : (
    <FastImage source={placeholderImage} style={styles.image} />
  );

  return (
    <View style={styles.container}>
      <OrderDetails
        imageComponent={image}
        horizontalSpacer={8}
        verticalSpacer={0}
        title={
          <Text style={styles.title} numberOfLines={2}>
            {eventName}
          </Text>
        }
        date={displayDate}
        dateIcon="calendar"
        companyName={venueName}
        companyIcon="location-marker"
      />
      <Spacer spacing={8} />
      <Divider color={Theme.colors.grey[600]} />
      <Spacer spacing={8} />
      <View style={styles.footer}>
        <View style={styles.counts}>
          {ticketsCount > 0 ? (
            <Count count={ticketsCount} icon={ticketsCount > 1 ? 'multiple-tickets' : 'profile-ticket'} />
          ) : null}
          {productsCount > 0 ? (
            <View style={styles.productCount}>
              <Count count={productsCount} icon="product1" />
            </View>
          ) : null}
        </View>
        <Text style={styles.amount}>{amount}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    backgroundColor: Theme.colors.white,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    padding: 8,
  },
  image: {
    height: 84,
    width: 84,
    borderRadius: 4,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counts: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productCount: {
    marginLeft: 8,
  },
  countText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
    includeFontPadding: false,
  },
  amount: {
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    textAlign: 'right',
  },
});

export default LinkOrderTile;
