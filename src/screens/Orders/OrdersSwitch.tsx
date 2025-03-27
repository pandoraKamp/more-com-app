import { StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';

import OrderTile from './OrderTile';

import { Theme } from '@theme';

interface OrdersSwitchProps {
  selectedMode: string;
  setSelectedMode: (mode: string) => void;
}

const OrdersSwitch = (props: OrdersSwitchProps) => {
  const { selectedMode, setSelectedMode } = props;
  const t = useT();

  return (
    <View style={styles.container}>
      <OrderTile title={t('Active')} onPress={() => setSelectedMode('ACTIVE')} isSelected={selectedMode === 'ACTIVE'}/>
      <OrderTile title={t('Past')} onPress={() => setSelectedMode('PAST')} isSelected={selectedMode === 'PAST'}/>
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
  },
});

export default OrdersSwitch;
