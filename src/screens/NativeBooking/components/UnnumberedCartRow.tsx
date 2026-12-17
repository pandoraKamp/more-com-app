import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

type Props = {
  title: string;
  zoneName: string;
  /** e.g. "35.00€" */
  price: string;
  onRemove: () => void;
  /** e.g. to drop the side padding inside an already padded container */
  style?: StyleProp<ViewStyle>;
};

/** A cart row for one ticket of an unnumbered section, as in NonNumberedCartSheet: no row/seat. */
const UnnumberedCartRow: React.FC<Props> = ({ zoneName, title, price, onRemove, style }) => (
  <View style={[styles.row, style]}>
    <View style={styles.left}>
      <Text style={styles.title}>{zoneName} - {title}</Text>
      <Spacer spacing={4} />
      <Text style={styles.price}>{price}</Text>
    </View>
    <IconButton name="x-circle" size={24} color={Theme.colors.darkBlue[900]} onPress={onRemove} />
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  left: { flex: 1, marginRight: 12 },
  title: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  price: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});

export default UnnumberedCartRow;
