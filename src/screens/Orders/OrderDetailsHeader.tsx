import { IconButton } from '@components/buttons';
import { Theme } from '@theme';
import { StyleSheet, View } from 'react-native';

const OrderDetailsHeader = (props) => {
    const {onPress} = props
  return (
    <View style={styles.container}>
      <IconButton name="chevron-left" size={24} color={Theme.colors.darkBlue[900]} onPress={onPress} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 28,
  },
});

export default OrderDetailsHeader;
