import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useT } from '@transifex/react';

import OrderTile from './OrderTile';

import { Theme } from '@theme';
import { ORDER_TYPES } from '../../constants/orders';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

interface OrdersSwitchProps {
  selectedMode: string;
  isLoading: boolean;
  onPastPress: () => void;
  onActivePress: () => void;
}

const OrdersSwitch = (props: OrdersSwitchProps) => {
  const { selectedMode, isLoading, onPastPress, onActivePress } = props;
  const t = useT();
  const { width } = useWindowDimensions();

  return isLoading ? (
      <SkeletonContent
        containerStyle={styles.container}
        isLoading={true}
        useAnimatedDriver={true}
        layout={[{ key: 'title', width: width - 32, height: 24, borderRadius: 4 }]}
        boneColor={Theme.colors.grey[600]}
      />
  ) : (
    <View style={[styles.container, {backgroundColor: Theme.colors.white}]}>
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
    padding: 2,
    height: 32,
  },
});

export default OrdersSwitch;
