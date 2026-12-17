import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

import { Theme } from '@theme';

type Props = {
  value: number;
  min?: number;
  max?: number;
  onIncrement: () => void;
  onDecrement: () => void;
};

const Stepper: React.FC<Props> = ({ value, min = 1, max = Infinity, onIncrement, onDecrement }) => (
  <View style={styles.stepper}>
    <TouchableOpacity style={styles.btn} onPress={onDecrement} disabled={value <= min}>
      <Text style={[styles.btnText, value <= min && styles.muted]}>{'−'}</Text>
    </TouchableOpacity>
    <Text style={styles.qty}>{value}</Text>
    <TouchableOpacity style={styles.btn} onPress={onIncrement} disabled={value >= max}>
      <Text style={[styles.btnText, value >= max && styles.muted]}>{'+'}</Text>
    </TouchableOpacity>
  </View>
);

const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_MUTED   = Theme.colors.grey[600];
const BORDER       = Theme.colors.grey[700];

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 4,
  },
  btn: {
    minHeight: 30,
    minWidth: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
    lineHeight: 22,
  },
  qty: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
    minWidth: 24,
    textAlign: 'center',
  },
  muted: { color: TEXT_MUTED },
});

export default Stepper;
