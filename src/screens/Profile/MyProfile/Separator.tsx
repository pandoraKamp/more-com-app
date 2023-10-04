import React from 'react';
import { Theme } from '@theme';
import { StyleSheet, View } from 'react-native';

export default function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  separator: {
    borderBottomColor: Theme.colors.grey[500],
    borderBottomWidth: 1,
    marginBottom: 8,
    paddingTop: 8,
  },
});
