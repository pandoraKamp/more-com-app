import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { ORDER_STATUS } from '../../constants/orders';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';

type OrderStatusProps = {
  status: typeof ORDER_STATUS;
};

const OrderStatus = (props: OrderStatusProps) => {
  const { status } = props;
  const t = useT();

  const UI = {
    [ORDER_STATUS.COMPLETED]: <View />,
    [ORDER_STATUS.PENDING]: (
      <View style={[styles.container, { backgroundColor: Theme.colors.orange[500] }]}>
        <Text style={styles.title} numberOfLines={1}>{t('Pending payment')}</Text>
      </View>
    ),
    [ORDER_STATUS.CANCELLED]: (
      <View style={[styles.container, { backgroundColor: Theme.colors.red[500] }]}>
        <Text style={styles.title} numberOfLines={1}>{t('Cancelled')}</Text>
      </View>
    ),
  };
  return UI[status];
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    flexShrink: 1,
    maxWidth: '100%',
  },
  title: {
    color: Theme.colors.white,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.overline,
    flexShrink: 1,
  },
});

export default OrderStatus;
