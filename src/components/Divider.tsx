import React from 'react';
import { View, StyleSheet } from 'react-native';

import { Theme } from '@theme';

const Divider = ({ color, fullWidth }: { color?: string; fullWidth?: boolean }) => {
  return (
    <View
      style={[
        styles.container,
        { borderBottomColor: color ?? Theme.colors.grey[600] },
        fullWidth && styles.fullWidth,
      ]}
    ></View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
  },
  fullWidth: {
    marginHorizontal: -32,
  },
});

export default Divider;
