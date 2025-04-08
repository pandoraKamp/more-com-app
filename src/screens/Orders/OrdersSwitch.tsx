import { StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';

import OrderTile from './OrderTile';

import { Theme } from '@theme';
import { ORDER_TYPES } from '../../constants/orders';

interface OrdersSwitchProps {
  selectedMode: string;
  onPastPress: () => void;
  onActivePress: () => void;
}

const OrdersSwitch = (props: OrdersSwitchProps) => {
  const { selectedMode, onPastPress, onActivePress } = props;
  const t = useT();

  return (
    <View style={styles.container}>
      <OrderTile title={t('Active')} onPress={onActivePress} isSelected={selectedMode === ORDER_TYPES.ACTIVE} />
      <OrderTile title={t('Past')} onPress={onPastPress} isSelected={selectedMode === ORDER_TYPES.PAST} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: Theme.colors.white,
    padding: 2,
    height: 32
  },
});

export default OrdersSwitch;
