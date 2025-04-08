import React, { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import Spacer from '@components/Spacer';
import OrderListItemRow from './OrderListItemRow';

type OrderDetailsProps = {
  imageComponent: ReactElement | null;
  horizontalSpacer: number;
  title: ReactElement;
  verticalSpacer: number;
  date: string;
  dateIcon: string;
  companyName: string;
  companyIcon: string;
};

const OrderDetails = (props: OrderDetailsProps) => {
  const { imageComponent, horizontalSpacer, title, verticalSpacer, date, dateIcon, companyName, companyIcon } = props;

  return (
    <View style={styles.simpleRow}>
      {imageComponent}
      <Spacer spacing={horizontalSpacer} horizontal />
      <View style={{ flex: 1 }}>
        {title}
        <View style={{flexGrow: 1}}/>
        <OrderListItemRow title={date} icon={dateIcon} />
        <OrderListItemRow title={companyName} icon={companyIcon} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  simpleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

export default OrderDetails;
