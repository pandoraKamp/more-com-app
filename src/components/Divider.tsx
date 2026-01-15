import { Theme } from '@theme';
import React from 'react';
import { View, StyleSheet } from 'react-native';

const Divider = ({ color }: { color?: string }) => {
  return <View style={[styles.container, { borderBottomColor: color ?? Theme.colors.grey[500] }]}></View>;
};

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
  },
});

export default Divider;
