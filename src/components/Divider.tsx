import { Theme } from '@theme';
import React from 'react';
import { View, StyleSheet } from 'react-native';

const Divider = () => {
  return <View style={styles.container}></View>;
};

const styles = StyleSheet.create({
  container: {
    borderBottomColor: Theme.colors.grey[500],
    borderBottomWidth: 1,
  },
});

export default Divider;
